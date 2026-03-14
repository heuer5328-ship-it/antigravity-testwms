import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const dateType = searchParams.get('dateType') || 'requestedDate'; // orderDate, processingDate, requestedDate
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');

    // Build the query
    const whereClause: any = {};
    whereClause.order = {};

    // 1. Status Filter (Applied to the parent Order)
    if (status) {
      whereClause.order.status = status;
    }

    // 2. Search Filter (Order Number, Customer, Item SKU, Item Name)
    if (search) {
      whereClause.OR = [
        { order: { orderNumber: { contains: search } } },
        { order: { customer: { contains: search } } },
        { item: { sku: { contains: search } } },
        { item: { name: { contains: search } } },
      ];
    }

    // 3. Date Filter (Applied to the parent Order)
    if (startDateStr || endDateStr) {
      const dateFilter: any = {};
      
      if (startDateStr) {
        const start = new Date(startDateStr);
        start.setHours(0, 0, 0, 0); // Start of day
        dateFilter.gte = start;
      }
      
      if (endDateStr) {
        const end = new Date(endDateStr);
        end.setHours(23, 59, 59, 999); // End of day
        dateFilter.lte = end;
      }

      // Apply to the selected dateType field on the parent Order
      if (dateType === 'orderDate' || dateType === 'processingDate' || dateType === 'requestedDate') {
        whereClause.order[dateType] = dateFilter;
      }
    }

    // Clean up empty order obj if no status or date filters were added
    if (Object.keys(whereClause.order).length === 0) {
        delete whereClause.order;
    }

    // Fetch OrderLines (Flat structure)
    const lines = await prisma.orderLine.findMany({
      where: whereClause,
      include: {
        order: true,
        item: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 500, // Limit to 500 records for performance
    });

    // Flatten for UI
    const result = lines.map((line: any) => ({
        id: line.id,
        orderId: line.orderId,
        orderNumber: line.order.orderNumber,
        customer: line.order.customer,
        status: line.order.status,
        orderDate: line.order.orderDate,
        processingDate: line.order.processingDate,
        requestedDate: line.order.requestedDate,
        itemId: line.itemId,
        itemSku: line.item.sku,
        itemName: line.item.name,
        itemUom: line.item.uom,
        itemQtyPerBox: line.item.qtyPerBox,
        reqQty: line.reqQty,
        allocQty: line.allocQty,
        pickQty: line.pickQty,
        createdAt: line.createdAt
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching outbound history:', error);
    return NextResponse.json({ error: 'Failed to fetch outbound history' }, { status: 500 });
  }
}
