import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import * as xlsx from 'xlsx';

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    // Read raw data
    const rows = xlsx.utils.sheet_to_json<any>(sheet, { defval: null });

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Empty file' }, { status: 400 });
    }

    let successCount = 0;
    let failedCount = 0;
    const errors: { row: number; error: string }[] = [];

    // Helper to find column keys regardless of exact text
    const findKey = (row: any, keywords: string[]) => {
      const keys = Object.keys(row);
      for (const key of keys) {
        const lower = key.toLowerCase();
        if (keywords.some(kw => lower.includes(kw))) return key;
      }
      return null;
    };

    // Pre-fetch all items and locations into memory for fast validation lookup
    const allItems = await prisma.item.findMany();
    const allLocs = await prisma.location.findMany();
    const itemMap = new Map(allItems.map(i => [i.sku, i]));
    const locMap = new Map(allLocs.map(l => [l.name, l]));

    // Sequential process to keep database state sane internally, but we can do it in separate transactions.
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2; // +1 for 0-index, +1 for header

      const skuKey = findKey(row, ['sku', '품번', 'item']);
      const fromLocKey = findKey(row, ['from', '출발', 'source']);
      const toLocKey = findKey(row, ['to', '도착', 'dest']);
      const qtyKey = findKey(row, ['qty', 'quantity', '수량']);

      const sku = skuKey ? String(row[skuKey]).trim() : null;
      const fromLocName = fromLocKey ? String(row[fromLocKey]).trim() : null;
      const toLocName = toLocKey ? String(row[toLocKey]).trim() : null;
      const quantityRaw = qtyKey ? Number(row[qtyKey]) : null;

      if (!sku || !fromLocName || !toLocName || !quantityRaw || isNaN(quantityRaw) || quantityRaw <= 0) {
        errors.push({ row: rowNum, error: 'Missing or Invalid Required Fields (SKU, From, To, Qty)' });
        failedCount++;
        continue;
      }

      if (fromLocName === toLocName) {
        errors.push({ row: rowNum, error: 'Source and Destination cannot be identical' });
        failedCount++;
        continue;
      }

      const item = itemMap.get(sku);
      if (!item) {
        errors.push({ row: rowNum, error: `SKU "${sku}" not found in Item Master` });
        failedCount++;
        continue;
      }

      const fromLoc = locMap.get(fromLocName);
      if (!fromLoc) {
        errors.push({ row: rowNum, error: `Source Location "${fromLocName}" not found` });
        failedCount++;
        continue;
      }
      
      const toLoc = locMap.get(toLocName);
      if (!toLoc) {
        errors.push({ row: rowNum, error: `Destination Location "${toLocName}" not found` });
        failedCount++;
        continue;
      }

      // Execute exactly one Transfer Sequence inside a transaction per row
      try {
        await prisma.$transaction(async (tx) => {
            // 1. Check Available inventory
            const sourceLpns = await tx.lpn.findMany({
                where: { itemId: item.id, locationId: fromLoc.id, status: 'AVAILABLE', quantity: { gt: 0 } },
                orderBy: { receivedDate: 'asc' }
            });
            const totalAvailable = sourceLpns.reduce((sum, l) => sum + l.quantity, 0);
            if (totalAvailable < quantityRaw) {
                throw new Error(`Insufficient quantity (Available: ${totalAvailable}, Req: ${quantityRaw})`);
            }

            // 2. Deduct
            let remaining = quantityRaw;
            for (const lpn of sourceLpns) {
                if (remaining <= 0) break;
                if (lpn.quantity <= remaining) {
                    remaining -= lpn.quantity;
                    await tx.lpn.update({ where: { id: lpn.id }, data: { quantity: 0, status: 'DEPLETED' } });
                } else {
                    await tx.lpn.update({ where: { id: lpn.id }, data: { quantity: lpn.quantity - remaining } });
                    remaining = 0;
                }
            }

            // 3. Add to Dest
            const existingDestLpn = await tx.lpn.findFirst({
                where: { itemId: item.id, locationId: toLoc.id, status: 'AVAILABLE' }
            });

            if (existingDestLpn) {
                await tx.lpn.update({ where: { id: existingDestLpn.id }, data: { quantity: existingDestLpn.quantity + quantityRaw } });
            } else {
                await tx.lpn.create({
                    data: {
                        lpnCode: `LPN-TRF-${Date.now()}-${i}`,
                        itemId: item.id,
                        locationId: toLoc.id,
                        quantity: quantityRaw,
                        status: 'AVAILABLE'
                    }
                });
            }
        });
        successCount++;
      } catch (e: any) {
        errors.push({ row: rowNum, error: e.message || 'Transaction Failed' });
        failedCount++;
      }
    }

    return NextResponse.json({
        totalRows: rows.length,
        created: successCount,
        failed: failedCount,
        errors
    });

  } catch (err: any) {
    console.error('Error processing bulk transfer upload:', err);
    return NextResponse.json({ error: 'Failed to process file' }, { status: 500 });
  }
}
