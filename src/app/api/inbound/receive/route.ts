import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sku, quantity, expiryDate } = body;

    if (!sku || !quantity || quantity <= 0) {
      return NextResponse.json({ error: 'SKU and quantity are required' }, { status: 400 });
    }

    // 1. Find item by SKU
    const item = await prisma.item.findUnique({ where: { sku } });
    if (!item) {
      return NextResponse.json({ error: `Item with SKU "${sku}" not found` }, { status: 404 });
    }

    // 2. Find RECV-DOCK location
    const recvDock = await prisma.location.findFirst({ where: { zone: 'RECEIVING' } });
    if (!recvDock) {
      return NextResponse.json({ error: 'RECV-DOCK location not found' }, { status: 500 });
    }

    // 3. Find a destination rack location for putaway
    const destLoc = await prisma.location.findFirst({
      where: { type: 'RACK' },
      orderBy: { name: 'asc' },
    });
    if (!destLoc) {
      return NextResponse.json({ error: 'No rack locations available' }, { status: 500 });
    }

    // 4. Generate LPN code
    const lpnCode = `LPN-${Date.now()}`;

    // 5. Create LPN at RECV-DOCK with HOLD status + dates
    const lpn = await prisma.lpn.create({
      data: {
        lpnCode,
        itemId: item.id,
        locationId: recvDock.id,
        quantity: Number(quantity),
        status: 'HOLD',
        receivedDate: new Date(),
        expiryDate: expiryDate ? new Date(expiryDate) : null,
      },
    });

    // 6. Create Putaway Task
    const task = await prisma.task.create({
      data: {
        taskType: 'PUTAWAY',
        status: 'PENDING',
        lpnId: lpn.id,
        sourceLocId: recvDock.id,
        destLocId: destLoc.id,
        quantity: Number(quantity),
      },
    });

    return NextResponse.json({ lpn, task }, { status: 201 });
  } catch (error) {
    console.error('Error receiving inbound:', error);
    return NextResponse.json({ error: 'Failed to process inbound receipt' }, { status: 500 });
  }
}
