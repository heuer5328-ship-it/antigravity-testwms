import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sku, fromLocationName, toLocationName, quantity } = body;

    // Validate request
    if (!sku || !fromLocationName || !toLocationName || quantity === undefined || quantity <= 0) {
      return NextResponse.json({ error: 'sku, fromLocationName, toLocationName, and a positive quantity are required' }, { status: 400 });
    }

    if (fromLocationName === toLocationName) {
      return NextResponse.json({ error: 'Source and Destination locations cannot be the same' }, { status: 400 });
    }

    // Lookup Item and Locations
    const [item, fromLoc, toLoc] = await Promise.all([
      prisma.item.findUnique({ where: { sku } }),
      prisma.location.findUnique({ where: { name: fromLocationName } }),
      prisma.location.findUnique({ where: { name: toLocationName } })
    ]);

    if (!item) return NextResponse.json({ error: `Item SKU "${sku}" not found` }, { status: 404 });
    if (!fromLoc) return NextResponse.json({ error: `Source Location "${fromLocationName}" not found` }, { status: 404 });
    if (!toLoc) return NextResponse.json({ error: `Destination Location "${toLocationName}" not found` }, { status: 404 });

    // Execute within a Transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Gather all AVAILABLE LPNs in the source location for this SKU, ordered by oldest first (FIFO)
      const sourceLpns = await tx.lpn.findMany({
        where: {
          itemId: item.id,
          locationId: fromLoc.id,
          status: 'AVAILABLE',
          quantity: { gt: 0 }
        },
        orderBy: { receivedDate: 'asc' }
      });

      const totalAvailableQty = sourceLpns.reduce((sum, lpn) => sum + lpn.quantity, 0);

      if (totalAvailableQty < quantity) {
        throw new Error(`Insufficient quantity. Available: ${totalAvailableQty}, Requested: ${quantity}`);
      }

      // 2. Deduct from source LPNs (FIFO)
      let remainingToTransfer = quantity;
      
      for (const lpn of sourceLpns) {
        if (remainingToTransfer <= 0) break;

        if (lpn.quantity <= remainingToTransfer) {
          // Consume entirely
          remainingToTransfer -= lpn.quantity;
          await tx.lpn.update({
            where: { id: lpn.id },
            data: { quantity: 0, status: 'DEPLETED' } // Or leave as AVAILABLE with 0 qty depending on core logic. Better to mark depleted/0
          });
        } else {
          // Consume partially
          await tx.lpn.update({
            where: { id: lpn.id },
            data: { quantity: lpn.quantity - remainingToTransfer }
          });
          remainingToTransfer = 0;
        }
      }

      // 3. Add to Destination Location
      // Look for an existing AVAILABLE LPN for this SKU in the destination to consolidate
      const existingDestLpn = await tx.lpn.findFirst({
        where: {
          itemId: item.id,
          locationId: toLoc.id,
          status: 'AVAILABLE'
        },
        orderBy: { receivedDate: 'desc' } // Add to the newest one, or oldest. Doesn't strictly matter for consolidation
      });

      if (existingDestLpn) {
        // Consolidate
        await tx.lpn.update({
          where: { id: existingDestLpn.id },
          data: { quantity: existingDestLpn.quantity + quantity }
        });
      } else {
        // Create new LPN
        const lpnCode = `LPN-TRF-${Date.now()}`;
        await tx.lpn.create({
          data: {
            lpnCode,
            itemId: item.id,
            locationId: toLoc.id,
            quantity: quantity,
            status: 'AVAILABLE'
          }
        });
      }

      return { success: true, transferred: quantity };
    });

    return NextResponse.json(result);

  } catch (error: any) {
    console.error('Error in SKU transfer:', error);
    // Return 400 if it was our thrown validation error inside the transaction, else 500
    const status = error.message.includes('Insufficient quantity') ? 400 : 500;
    return NextResponse.json({ error: error.message || 'Failed to transfer inventory' }, { status });
  }
}
