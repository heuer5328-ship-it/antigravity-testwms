import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get orders ready to ship (PICKING or ALLOCATED with all items picked)
export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      where: { status: { in: ['PICKING', 'PACKED'] } },
      orderBy: { createdAt: 'desc' },
      include: { lines: { include: { item: true } } },
    });
    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error fetching ship orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { lines: { include: { item: true } } },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      // Mark order as SHIPPED
      await tx.order.update({
        where: { id: orderId },
        data: { status: 'SHIPPED' },
      });

      // Find all tasks related to this order to get their LPNs
      const tasks = await tx.task.findMany({
        where: { orderId: orderId },
      });

      const lpnIds = tasks.map(t => t.lpnId);

      // Mark all those LPNs as SHIPPED
      if (lpnIds.length > 0) {
        await tx.lpn.updateMany({
          where: { id: { in: lpnIds } },
          data: { status: 'SHIPPED' },
        });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error shipping order:', error);
    return NextResponse.json({ error: 'Failed to ship order' }, { status: 500 });
  }
}
