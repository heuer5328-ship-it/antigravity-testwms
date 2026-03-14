import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET: Daily outbound report — Orders and shipped quantities per day
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = Number(searchParams.get('days') || '30');

    const since = new Date();
    since.setDate(since.getDate() - days);
    since.setHours(0, 0, 0, 0);

    // Get all orders updated in the period (shipped, allocated, picking, packed)
    const orders = await prisma.order.findMany({
      where: { updatedAt: { gte: since } },
      orderBy: { updatedAt: 'desc' },
      include: { lines: { include: { item: true } } },
    });

    // Group by date
    const dailyMap = new Map<string, { date: string; orderCount: number; shippedCount: number; totalReqQty: number; totalPickQty: number; items: Map<string, { sku: string; name: string; reqQty: number; pickQty: number }> }>();

    for (const order of orders) {
      const dateKey = new Date(order.updatedAt).toISOString().slice(0, 10);

      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, { date: dateKey, orderCount: 0, shippedCount: 0, totalReqQty: 0, totalPickQty: 0, items: new Map() });
      }
      const day = dailyMap.get(dateKey)!;
      day.orderCount += 1;
      if (order.status === 'SHIPPED') day.shippedCount += 1;

      for (const line of order.lines) {
        day.totalReqQty += line.reqQty;
        day.totalPickQty += line.pickQty;

        const itemKey = line.item.sku;
        if (!day.items.has(itemKey)) {
          day.items.set(itemKey, { sku: line.item.sku, name: line.item.name, reqQty: 0, pickQty: 0 });
        }
        const itemEntry = day.items.get(itemKey)!;
        itemEntry.reqQty += line.reqQty;
        itemEntry.pickQty += line.pickQty;
      }
    }

    const daily = Array.from(dailyMap.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(d => ({ ...d, items: Array.from(d.items.values()).sort((a, b) => b.reqQty - a.reqQty) }));

    return NextResponse.json({
      totalOrders: orders.length,
      totalShipped: orders.filter(o => o.status === 'SHIPPED').length,
      totalReqQty: orders.reduce((s, o) => s + o.lines.reduce((ls, l) => ls + l.reqQty, 0), 0),
      days: daily,
    });
  } catch (error) {
    console.error('Error fetching outbound report:', error);
    return NextResponse.json({ error: 'Failed to fetch outbound report' }, { status: 500 });
  }
}
