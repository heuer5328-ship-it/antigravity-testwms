import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// POST: Confirm receipt against a PO — create LPNs and update receivedQty
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { poId, lines, expiryDate } = body as {
      poId: string;
      lines: { lineId: string; receiveQty: number }[];
      expiryDate?: string;
    };

    if (!poId || !lines || lines.length === 0) {
      return NextResponse.json({ error: 'poId and lines are required' }, { status: 400 });
    }

    const po = await prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: { lines: { include: { item: true } } },
    });

    if (!po) {
      return NextResponse.json({ error: 'PO not found' }, { status: 404 });
    }
    if (po.status === 'CLOSED') {
      return NextResponse.json({ error: 'PO is already closed' }, { status: 400 });
    }

    const recvDock = await prisma.location.findFirst({ where: { zone: 'RECEIVING' } });
    if (!recvDock) {
      return NextResponse.json({ error: 'RECV-DOCK location not found' }, { status: 500 });
    }
    const destLoc = await prisma.location.findFirst({ where: { type: 'RACK' }, orderBy: { name: 'asc' } });
    if (!destLoc) {
      return NextResponse.json({ error: 'No rack locations available' }, { status: 500 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const createdLpns = [];

      for (const lineInput of lines) {
        const poLine = po.lines.find(l => l.id === lineInput.lineId);
        if (!poLine) continue;
        if (lineInput.receiveQty <= 0) continue;

        const lpnCode = `LPN-${Date.now()}-${poLine.item.sku}`;

        // Create LPN
        const lpn = await tx.lpn.create({
          data: {
            lpnCode,
            itemId: poLine.itemId,
            locationId: recvDock.id,
            quantity: lineInput.receiveQty,
            status: 'HOLD',
            receivedDate: new Date(),
            expiryDate: expiryDate ? new Date(expiryDate) : null,
          },
        });

        // Create Putaway Task
        await tx.task.create({
          data: {
            taskType: 'PUTAWAY',
            status: 'PENDING',
            lpnId: lpn.id,
            sourceLocId: recvDock.id,
            destLocId: destLoc.id,
            quantity: lineInput.receiveQty,
          },
        });

        // Update PO line receivedQty
        await tx.purchaseOrderLine.update({
          where: { id: lineInput.lineId },
          data: { receivedQty: { increment: lineInput.receiveQty } },
        });

        createdLpns.push({ lpnCode, sku: poLine.item.sku, quantity: lineInput.receiveQty });
      }

      // Check if all lines are fully received → close PO
      const updatedPo = await tx.purchaseOrder.findUnique({
        where: { id: poId },
        include: { lines: true },
      });
      const allReceived = updatedPo?.lines.every(l => l.receivedQty >= l.orderedQty);

      await tx.purchaseOrder.update({
        where: { id: poId },
        data: { status: allReceived ? 'CLOSED' : 'RECEIVING' },
      });

      return {
        poNumber: po.poNumber,
        status: allReceived ? 'CLOSED' : 'RECEIVING',
        createdLpns,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error confirming receipt:', error);
    return NextResponse.json({ error: 'Failed to confirm receipt' }, { status: 500 });
  }
}
