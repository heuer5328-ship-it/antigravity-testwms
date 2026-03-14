import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';

const prisma = new PrismaClient();

// Excel Upload: Parse Excel file and create multiple orders
// Expected columns: customer, sku, quantity
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Read file buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse Excel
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

    // Validate and normalize column names (case-insensitive)
    const normalizeKey = (row: Record<string, any>, keys: string[]): string | undefined => {
      for (const key of Object.keys(row)) {
        if (keys.includes(key.toLowerCase().trim())) {
          return row[key]?.toString().trim();
        }
      }
      return undefined;
    };

    const createdOrders = [];
    const errors: { row: number; error: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const customer = normalizeKey(row, ['customer', 'customer name', '고객', '고객명', '거래처']);
      const sku = normalizeKey(row, ['sku', 'item', 'item_sku', '품목', '자재코드', '품번']);
      const qtyStr = normalizeKey(row, ['quantity', 'qty', '수량']);
      const orderTypeRaw = normalizeKey(row, ['ordertype', 'order_type', 'type', '오더타입', '구분', '긴급']);
      const orderDateRaw = normalizeKey(row, ['orderdate', 'order_date', '오더등록일', '등록일']);
      const processingDateRaw = normalizeKey(row, ['processingdate', 'processing_date', '센터작업일', '작업일']);
      const requestedDateRaw = normalizeKey(row, ['requesteddate', 'requested_date', '출하요청일', '요청일']);

      if (!customer || !sku || !qtyStr) {
        errors.push({ row: i + 2, error: `Missing required fields (customer/sku/quantity). Found: customer="${customer || ''}", sku="${sku || ''}", qty="${qtyStr || ''}"` });
        continue;
      }

      const quantity = Number(qtyStr);
      if (isNaN(quantity) || quantity <= 0) {
        errors.push({ row: i + 2, error: `Invalid quantity: "${qtyStr}"` });
        continue;
      }

      // Validate item exists
      const item = await prisma.item.findUnique({ where: { sku } });
      if (!item) {
        errors.push({ row: i + 2, error: `Item SKU "${sku}" not found in master data` });
        continue;
      }

      // Create order
      try {
        const orderNumber = `ORD-${Date.now()}-${i}`;
        const order = await prisma.order.create({
          data: {
            orderNumber,
            customer,
            orderType: (orderTypeRaw?.toUpperCase() === 'URGENT' || orderTypeRaw === '긴급') ? 'URGENT' : 'NORMAL',
            status: 'NEW',
            // @ts-ignore
            orderDate: orderDateRaw ? new Date(orderDateRaw) : null,
            // @ts-ignore
            processingDate: processingDateRaw ? new Date(processingDateRaw) : null,
            // @ts-ignore
            requestedDate: requestedDateRaw ? new Date(requestedDateRaw) : null,
            lines: {
              create: [{ itemId: item.id, reqQty: quantity }],
            },
          },
          include: { lines: { include: { item: true } } },
        });
        createdOrders.push({
          orderNumber: order.orderNumber,
          customer,
          sku,
          quantity,
        });
      } catch (err) {
        errors.push({ row: i + 2, error: `Failed to create order` });
      }
    }

    return NextResponse.json({
      totalRows: rows.length,
      created: createdOrders.length,
      failed: errors.length,
      createdOrders,
      errors,
    });
  } catch (error) {
    console.error('Error processing Excel upload:', error);
    return NextResponse.json({ error: 'Failed to process Excel file' }, { status: 500 });
  }
}
