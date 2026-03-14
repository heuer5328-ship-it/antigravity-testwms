import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';

const prisma = new PrismaClient();

// Excel Upload: Parse Excel file and process bulk inbound receipts
// Expected columns: sku, quantity, expiryDate (optional)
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

    // Find RECV-DOCK and destination rack
    const recvDock = await prisma.location.findFirst({ where: { zone: 'RECEIVING' } });
    if (!recvDock) {
      return NextResponse.json({ error: 'RECV-DOCK location not found' }, { status: 500 });
    }
    const destLoc = await prisma.location.findFirst({
      where: { type: 'RACK' },
      orderBy: { name: 'asc' },
    });
    if (!destLoc) {
      return NextResponse.json({ error: 'No rack locations available' }, { status: 500 });
    }

    // Flexible column name matching
    const normalizeKey = (row: Record<string, any>, keys: string[]): string | undefined => {
      for (const key of Object.keys(row)) {
        if (keys.includes(key.toLowerCase().trim())) {
          return row[key]?.toString().trim();
        }
      }
      return undefined;
    };

    const created: { lpnCode: string; sku: string; quantity: number }[] = [];
    const errors: { row: number; error: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const sku = normalizeKey(row, ['sku', 'item', 'item_sku', '품목', '자재코드', '품번']);
      const qtyStr = normalizeKey(row, ['quantity', 'qty', '수량']);
      const expiryStr = normalizeKey(row, ['expirydate', 'expiry_date', 'expiry', '유통기한', '유효기간']);

      if (!sku || !qtyStr) {
        errors.push({ row: i + 2, error: `Missing required fields. sku="${sku || ''}", qty="${qtyStr || ''}"` });
        continue;
      }

      const quantity = Number(qtyStr);
      if (isNaN(quantity) || quantity <= 0) {
        errors.push({ row: i + 2, error: `Invalid quantity: "${qtyStr}"` });
        continue;
      }

      const item = await prisma.item.findUnique({ where: { sku } });
      if (!item) {
        errors.push({ row: i + 2, error: `Item SKU "${sku}" not found in master data` });
        continue;
      }

      try {
        const lpnCode = `LPN-${Date.now()}-${i}`;

        // Parse expiry date
        let expiryDate: Date | null = null;
        if (expiryStr) {
          const parsed = new Date(expiryStr);
          if (!isNaN(parsed.getTime())) {
            expiryDate = parsed;
          }
        }

        // Create LPN at RECV-DOCK
        const lpn = await prisma.lpn.create({
          data: {
            lpnCode,
            itemId: item.id,
            locationId: recvDock.id,
            quantity,
            status: 'HOLD',
            receivedDate: new Date(),
            expiryDate,
          },
        });

        // Create Putaway Task
        await prisma.task.create({
          data: {
            taskType: 'PUTAWAY',
            status: 'PENDING',
            lpnId: lpn.id,
            sourceLocId: recvDock.id,
            destLocId: destLoc.id,
            quantity,
          },
        });

        created.push({ lpnCode, sku, quantity });
      } catch {
        errors.push({ row: i + 2, error: 'Failed to create LPN/task' });
      }
    }

    return NextResponse.json({
      totalRows: rows.length,
      created: created.length,
      failed: errors.length,
      createdItems: created,
      errors,
    });
  } catch (error) {
    console.error('Error processing inbound Excel upload:', error);
    return NextResponse.json({ error: 'Failed to process Excel file' }, { status: 500 });
  }
}
