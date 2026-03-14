import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const dateType = searchParams.get('dateType') || 'orderDate'; // orderDate, processingDate, requestedDate
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const whereClause: any = {};
    
    if (startDate || endDate) {
      const dateFilter: any = {};
      if (startDate) dateFilter.gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.lte = end;
      }
      if (dateType === 'orderDate' || dateType === 'processingDate' || dateType === 'requestedDate') {
        whereClause[dateType] = dateFilter;
      }
    }

    if (status && status !== 'ALL') {
      whereClause.status = status;
    }

    if (search) {
      whereClause.OR = [
        { orderNumber: { contains: search } },
        { customer: { contains: search } }
      ];
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        lines: {
          include: {
            item: true
          }
        }
      }
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { customer, sku, quantity, orderType, orderDate, processingDate, requestedDate } = body;

    if (!customer || !sku || !quantity || quantity <= 0) {
      return NextResponse.json({ error: 'customer, sku, and quantity are required' }, { status: 400 });
    }

    const item = await prisma.item.findUnique({ where: { sku } });
    if (!item) {
      return NextResponse.json({ error: `Item with SKU "${sku}" not found` }, { status: 404 });
    }

    const orderNumber = `ORD-${Date.now()}`;
    const order = await prisma.order.create({
      data: {
        orderNumber,
        customer,
        orderType: orderType === 'URGENT' ? 'URGENT' : 'NORMAL',
        status: 'NEW',
        // @ts-ignore
        orderDate: orderDate ? new Date(orderDate) : null,
        // @ts-ignore
        processingDate: processingDate ? new Date(processingDate) : null,
        // @ts-ignore
        requestedDate: requestedDate ? new Date(requestedDate) : null,
        lines: {
          create: [{ itemId: item.id, reqQty: Number(quantity) }],
        },
      },
      include: { lines: { include: { item: true } } },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
