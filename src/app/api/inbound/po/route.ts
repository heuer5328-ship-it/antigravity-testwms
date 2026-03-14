import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET: List all Purchase Orders
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const whereClause: any = {};
    if (startDate || endDate) {
      // For inbound, filtering by 'expectedDate' is more common, or 'orderDate'. We'll use orderDate if it exists, fallback generic
      whereClause.orderDate = {};
      if (startDate) whereClause.orderDate.gte = new Date(startDate);
      if (endDate) whereClause.orderDate.lte = new Date(endDate);
    }

    const pos = await prisma.purchaseOrder.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        vendor: true,
        lines: { include: { item: true } },
      },
    });
    return NextResponse.json(pos);
  } catch (error) {
    console.error('Error fetching POs:', error);
    return NextResponse.json({ error: 'Failed to fetch POs' }, { status: 500 });
  }
}

// POST: Create a new Purchase Order
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { vendorCode, expectedDate, orderDate, processingDate, remark, lines, orderType } = body as {
      vendorCode: string;
      expectedDate?: string;
      orderDate?: string;
      processingDate?: string;
      remark?: string;
      orderType?: string;
      lines: { sku: string; quantity: number }[];
    };

    if (!vendorCode || !lines || lines.length === 0) {
      return NextResponse.json({ error: 'vendorCode and at least one line are required' }, { status: 400 });
    }

    const vendor = await prisma.vendor.findUnique({ where: { code: vendorCode } });
    if (!vendor) {
      return NextResponse.json({ error: `Vendor "${vendorCode}" not found` }, { status: 404 });
    }

    // Validate all SKUs
    const lineData = [];
    for (const line of lines) {
      if (!line.sku || !line.quantity || line.quantity <= 0) {
        return NextResponse.json({ error: `Invalid line: sku="${line.sku}", qty=${line.quantity}` }, { status: 400 });
      }
      const item = await prisma.item.findUnique({ where: { sku: line.sku } });
      if (!item) {
        return NextResponse.json({ error: `Item SKU "${line.sku}" not found` }, { status: 404 });
      }
      lineData.push({ itemId: item.id, orderedQty: line.quantity });
    }

    const poNumber = `PO-${Date.now()}`;
    const po = await prisma.purchaseOrder.create({
      data: {
        poNumber,
        vendorId: vendor.id,
        orderType: orderType === 'URGENT' ? 'URGENT' : 'NORMAL',
        status: 'CONFIRMED',
        // @ts-ignore
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        // @ts-ignore
        orderDate: orderDate ? new Date(orderDate) : null,
        // @ts-ignore
        processingDate: processingDate ? new Date(processingDate) : null,
        remark: remark || null,
        lines: { create: lineData },
      },
      include: { vendor: true, lines: { include: { item: true } } },
    });

    return NextResponse.json(po, { status: 201 });
  } catch (error) {
    console.error('Error creating PO:', error);
    return NextResponse.json({ error: 'Failed to create PO' }, { status: 500 });
  }
}
