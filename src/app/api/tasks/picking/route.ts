import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';
    const customer = searchParams.get('customer') || '';
    const orderType = searchParams.get('orderType') || '';
    const dateType = searchParams.get('dateType') || 'requestedDate';

    const whereClause: any = {
      taskType: 'PICKING',
      status: { in: ['PENDING', 'IN_PROGRESS'] },
    };

    const orderWhere: any = {};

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

    if (Object.keys(orderWhere).length > 0) {
      whereClause.order = orderWhere;
    }

    const tasks = await prisma.task.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        lpn: { include: { item: true } },
        sourceLoc: true,
        destLoc: true,
        order: true,
      },
    });
    return NextResponse.json(tasks);
  } catch (error) {
    console.error('Error fetching picking tasks:', error);
    return NextResponse.json({ error: 'Failed to fetch picking tasks' }, { status: 500 });
  }
}
