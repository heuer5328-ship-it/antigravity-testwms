import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET: Fetch LPNs ready to be packed (status AVAILABLE at SHIP-DOCK, with a Picked order line)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const customer = searchParams.get('customer') || '';
    const orderType = searchParams.get('orderType') || '';
    const dateType = searchParams.get('dateType') || 'requestedDate';

    const orderWhere: any = { status: 'PICKED' };

    if (search) {
      orderWhere.OR = [
        { orderNumber: { contains: search } },
        { customer: { contains: search } },
      ];
    }
    
    if (customer) {
      orderWhere.customer = { contains: customer };
    }
    
    if (orderType && orderType !== 'ALL') {
      orderWhere.orderType = orderType;
    }

    if (startDate && endDate) {
      if (['orderDate', 'processingDate', 'requestedDate'].includes(dateType)) {
        orderWhere[dateType] = {
          gte: new Date(`${startDate}T00:00:00.000Z`),
          lte: new Date(`${endDate}T23:59:59.999Z`),
        };
      }
    }

    const packableOrders = await prisma.order.findMany({
      where: orderWhere,
      include: {
        lines: { include: { item: true } },
        tasks: {
          where: { taskType: 'PICKING', status: 'COMPLETED' },
          include: {
            lpn: { include: { location: true, item: true } }
          }
        }
      }
    });

    // Map this to a flat list of LPNs ready to pack
    let pickedLpns: any[] = [];
    
    for (const order of packableOrders) {
      for (const task of order.tasks) {
        if (task.lpn && task.lpn.status === 'AVAILABLE') { // Assuming picking moves it to AVAILABLE in DOCK
          pickedLpns.push({
            id: task.lpn.id,
            code: task.lpn.lpnCode,
            order: order.orderNumber,
            orderId: order.id,
            item: task.lpn.item.name,
            sku: task.lpn.item.sku,
            uom: task.lpn.item.uom,
            qtyPerBox: task.lpn.item.qtyPerBox,
            qty: task.lpn.quantity,
            orderDate: order.orderDate,
            processingDate: order.processingDate,
            requestedDate: order.requestedDate,
          });
        }
      }
    }
    
    // Deduplicate in case multiple tasks point to same LPN
    const uniqueLpns = Array.from(new Map(pickedLpns.map(l => [l.id, l])).values());

    return NextResponse.json(uniqueLpns);
  } catch (error) {
    console.error('Error fetching packable LPNs:', error);
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 });
  }
}

// POST: Confirm Packing of an LPN
export async function POST(request: Request) {
  try {
    const { lpnId, lpnIds, container } = await request.json();
    
    const targets = lpnIds || (lpnId ? [lpnId] : []);

    if (targets.length === 0) {
      return NextResponse.json({ error: 'No LPNs provided' }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Update LPN statuses to PACKED
      await tx.lpn.updateMany({
        where: { id: { in: targets } },
        data: { status: 'PACKED' },
      });

      // Get updated lpns with their tasks to find associated orders
      const updatedLpns = await tx.lpn.findMany({
        where: { id: { in: targets } },
        include: { tasks: { where: { taskType: 'PICKING' } } }
      });

      // Find all unique order IDs affected
      const orderIdsToUpdate = new Set<string>();
      for (const lpn of updatedLpns) {
        for (const task of lpn.tasks) {
          if (task.orderId) {
            orderIdsToUpdate.add(task.orderId);
          }
        }
      }

      // For each affected order, check if ALL its tasks have LPNs that are PACKED or SHIPPED
      for (const orderId of Array.from(orderIdsToUpdate)) {
        const orderTasks = await tx.task.findMany({
          where: { orderId, taskType: 'PICKING', status: 'COMPLETED' },
          include: { lpn: true }
        });
        
        const allPacked = orderTasks.every(t => t.lpn.status === 'PACKED' || t.lpn.status === 'SHIPPED');
        if (allPacked) {
          await tx.order.update({
             where: { id: orderId },
             data: { status: 'PACKED' }
          });
        }
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error confirming packing:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
