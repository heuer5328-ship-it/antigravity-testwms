import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Wave Allocation: Create Picking Tasks for selected orders
// Supports FIFO (oldest first) and LIFO (newest first) allocation strategies
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderIds, strategy = 'FIFO' } = body as { orderIds: string[]; strategy?: 'FIFO' | 'LIFO' };

    if (!orderIds || orderIds.length === 0) {
      return NextResponse.json({ error: 'orderIds are required' }, { status: 400 });
    }

    if (!['FIFO', 'LIFO'].includes(strategy)) {
      return NextResponse.json({ error: 'strategy must be FIFO or LIFO' }, { status: 400 });
    }

    const shipDock = await prisma.location.findFirst({ where: { zone: 'SHIPPING' } });
    if (!shipDock) {
      return NextResponse.json({ error: 'SHIP-DOCK location not found' }, { status: 500 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const createdTasks = [];
      const allocationDetails: { orderNumber: string; lpnCode: string; sku: string; uom: string; qtyPerBox: number | null; qty: number; receivedDate: string }[] = [];
      const warnings: string[] = [];

      for (const orderId of orderIds) {
        const order = await tx.order.findUnique({
          where: { id: orderId },
          include: { lines: { include: { item: true } } },
        });
        if (!order || order.status !== 'NEW') continue;

        for (const line of order.lines) {
          let remaining = line.reqQty - line.allocQty;
          if (remaining <= 0) continue;

          // Find available LPNs for this item, sorted by strategy
          const availableLpns = await tx.lpn.findMany({
            where: {
              itemId: line.itemId,
              status: 'AVAILABLE',
              quantity: { gt: 0 },
              // @ts-ignore
              location: {
                is: { status: 'AVAILABLE' } // Do not pick from HOLD locations
              }
            } as any,
            orderBy: {
              receivedDate: strategy === 'FIFO' ? 'asc' : 'desc',
            },
            include: { location: true, item: true },
          });

          for (const lpn of availableLpns) {
            if (remaining <= 0) break;

            const allocQty = Math.min(lpn.quantity, remaining);
            let allocatedLpnId = lpn.id;
            let allocatedLpnCode = lpn.lpnCode;

            // Allocate LPN (full or partial)
            if (allocQty === lpn.quantity) {
              // Full allocation — mark as ALLOCATED
              await tx.lpn.update({
                where: { id: lpn.id },
                data: { status: 'ALLOCATED' },
              });
            } else {
              // Partial allocation — decrease quantity of original LPN
              await tx.lpn.update({
                where: { id: lpn.id },
                data: { quantity: { decrement: allocQty } },
              });

              // Create a new split LPN for the allocated quantity
              const splitLpnCode = `${lpn.lpnCode}-SPLIT-${Date.now()}`;
              const splitLpn = await tx.lpn.create({
                data: {
                  lpnCode: splitLpnCode,
                  itemId: lpn.itemId,
                  locationId: lpn.locationId,
                  quantity: allocQty,
                  status: 'ALLOCATED',
                  receivedDate: lpn.receivedDate,
                  expiryDate: lpn.expiryDate,
                }
              });
              allocatedLpnId = splitLpn.id;
              allocatedLpnCode = splitLpn.lpnCode;
            }

            // Update order line
            await tx.orderLine.update({
              where: { id: line.id },
              data: { allocQty: { increment: allocQty } },
            });

            // Create Picking Task linked to the Order
            const task = await tx.task.create({
              data: {
                taskType: 'PICKING',
                status: 'PENDING',
                lpnId: allocatedLpnId,
                sourceLocId: lpn.locationId,
                destLocId: shipDock.id,
                quantity: allocQty,
                orderId: order.id,
              },
            });

            createdTasks.push(task);
            allocationDetails.push({
              orderNumber: order.orderNumber,
              lpnCode: allocatedLpnCode, // The split or full LPN
              sku: line.item.sku,         // Read from the order line
              uom: line.item.uom,
              qtyPerBox: line.item.qtyPerBox,
              qty: allocQty,
              receivedDate: lpn.receivedDate.toISOString(),
            });

            remaining -= allocQty;
          }

          if (remaining > 0) {
            warnings.push(`오더 ${order.orderNumber}의 [${line.item.sku}] 품목 가용 재고가 부족하거나 HOLD 상태입니다. (부족수량: ${remaining})`);
          }
        }

        // Update order status if fully allocated
        const updatedOrder = await tx.order.findUnique({
          where: { id: orderId },
          include: { lines: true }
        });
        
        if (updatedOrder) {
          const isFullyAllocated = updatedOrder.lines.every(l => l.allocQty >= l.reqQty);
          await tx.order.update({
            where: { id: orderId },
            data: { status: isFullyAllocated ? 'ALLOCATED' : 'NEW' }, // Or PARTIALLY_ALLOCATED if added to schema
          });
        }
      }
      
      return { createdTasks, allocationDetails, warnings };
    });

    return NextResponse.json({
      strategy,
      createdTasks: result.createdTasks,
      allocationDetails: result.allocationDetails,
      warnings: result.warnings,
    });
  } catch (error) {
    console.error('Error allocating orders:', error);
    return NextResponse.json({ error: 'Failed to allocate orders' }, { status: 500 });
  }
}
