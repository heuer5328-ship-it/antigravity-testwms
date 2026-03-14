import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';

const prisma = new PrismaClient();

// Excel Upload: Parse Excel and create Purchase Orders
// Expected columns: vendorCode, sku, quantity, expectedDate(optional), remark(optional)
// Multiple lines with the same vendorCode will be grouped into one PO
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json({ error: 'Excel file has no sheets' }, { status: 400 });
    }

    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Excel file has no data rows' }, { status: 400 });
    }

    const normalizeKey = (row: Record<string, any>, keys: string[]): string | undefined => {
      for (const key of Object.keys(row)) {
        if (keys.includes(key.toLowerCase().trim())) {
          return row[key]?.toString().trim();
        }
      }
      return undefined;
    };

    // Group rows by vendorCode to create one PO per vendor
    const poGroups = new Map<string, { expectedDate?: string; orderDate?: string; processingDate?: string; remark?: string; orderType?: string; lines: { sku: string; quantity: number; rowNum: number }[] }>();
    const errors: { row: number; error: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const vendorCode = normalizeKey(row, ['vendorcode', 'vendor_code', 'vendor', '벤더코드', '벤더', '공급업체']);
      const sku = normalizeKey(row, ['sku', 'item', 'item_sku', '품목', '자재코드', '품번']);
      const qtyStr = normalizeKey(row, ['quantity', 'qty', '수량', '발주수량']);
      const expectedDate = normalizeKey(row, ['expecteddate', 'expected_date', '입고예정일', '예정일']);
      const orderDate = normalizeKey(row, ['orderdate', 'order_date', '오더등록일', '등록일']);
      const processingDate = normalizeKey(row, ['processingdate', 'processing_date', '센터작업일', '작업일']);
      const remark = normalizeKey(row, ['remark', '비고', '메모']);
      const orderTypeRaw = normalizeKey(row, ['ordertype', 'order_type', 'type', '오더타입', '구분', '긴급']);

      if (!vendorCode || !sku || !qtyStr) {
        errors.push({ row: i + 2, error: `Missing required fields. vendor="${vendorCode || ''}", sku="${sku || ''}", qty="${qtyStr || ''}"` });
        continue;
      }

      const quantity = Number(qtyStr);
      if (isNaN(quantity) || quantity <= 0) {
        errors.push({ row: i + 2, error: `Invalid quantity: "${qtyStr}"` });
        continue;
      }

      if (!poGroups.has(vendorCode)) {
        poGroups.set(vendorCode, { expectedDate, orderDate, processingDate, remark, orderType: orderTypeRaw, lines: [] });
      }
      poGroups.get(vendorCode)!.lines.push({ sku, quantity, rowNum: i + 2 });
    }

    const createdPOs: { poNumber: string; vendorCode: string; lineCount: number }[] = [];

    for (const [vendorCode, group] of poGroups) {
      const vendor = await prisma.vendor.findUnique({ where: { code: vendorCode } });
      if (!vendor) {
        group.lines.forEach(l => errors.push({ row: l.rowNum, error: `Vendor "${vendorCode}" not found` }));
        continue;
      }

      const lineData = [];
      for (const line of group.lines) {
        const item = await prisma.item.findUnique({ where: { sku: line.sku } });
        if (!item) {
          errors.push({ row: line.rowNum, error: `Item SKU "${line.sku}" not found` });
          continue;
        }
        lineData.push({ itemId: item.id, orderedQty: line.quantity });
      }

      if (lineData.length === 0) continue;

      try {
        const poNumber = `PO-${Date.now()}-${vendorCode}`;
        await prisma.purchaseOrder.create({
          data: {
            poNumber,
            vendorId: vendor.id,
            orderType: (group.orderType?.toUpperCase() === 'URGENT' || group.orderType === '긴급') ? 'URGENT' : 'NORMAL',
            status: 'CONFIRMED',
            // @ts-ignore
            expectedDate: group.expectedDate ? new Date(group.expectedDate) : null,
            // @ts-ignore
            orderDate: group.orderDate ? new Date(group.orderDate) : null,
            // @ts-ignore
            processingDate: group.processingDate ? new Date(group.processingDate) : null,
            remark: group.remark || null,
            lines: { create: lineData },
          },
        });
        createdPOs.push({ poNumber, vendorCode, lineCount: lineData.length });
      } catch {
        group.lines.forEach(l => errors.push({ row: l.rowNum, error: 'Failed to create PO' }));
      }
    }

    return NextResponse.json({
      totalRows: rows.length,
      created: createdPOs.length,
      failed: errors.length,
      createdPOs,
      errors,
    });
  } catch (error) {
    console.error('Error processing PO Excel upload:', error);
    return NextResponse.json({ error: 'Failed to process Excel file' }, { status: 500 });
  }
}
