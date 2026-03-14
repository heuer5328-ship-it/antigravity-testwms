import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET: Daily inbound report — LPNs received per day with item details
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = Number(searchParams.get('days') || '30');

    const since = new Date();
    since.setDate(since.getDate() - days);
    since.setHours(0, 0, 0, 0);

    const lpns = await prisma.lpn.findMany({
      where: { receivedDate: { gte: since } },
      orderBy: { receivedDate: 'desc' },
      include: { item: true, location: true },
    });

    // Group by date
    const dailyMap = new Map<string, { date: string; totalQty: number; lpnCount: number; items: Map<string, { sku: string; name: string; qty: number; count: number }> }>();

    for (const lpn of lpns) {
      const dateKey = lpn.receivedDate
        ? new Date(lpn.receivedDate).toISOString().slice(0, 10)
        : new Date(lpn.createdAt).toISOString().slice(0, 10);

      if (!dailyMap.has(dateKey)) {
        dailyMap.set(dateKey, { date: dateKey, totalQty: 0, lpnCount: 0, items: new Map() });
      }
      const day = dailyMap.get(dateKey)!;
      day.totalQty += lpn.quantity;
      day.lpnCount += 1;

      const itemKey = lpn.item.sku;
      if (!day.items.has(itemKey)) {
        day.items.set(itemKey, { sku: lpn.item.sku, name: lpn.item.name, qty: 0, count: 0 });
      }
      const itemEntry = day.items.get(itemKey)!;
      itemEntry.qty += lpn.quantity;
      itemEntry.count += 1;
    }

    const daily = Array.from(dailyMap.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(d => ({ ...d, items: Array.from(d.items.values()).sort((a, b) => b.qty - a.qty) }));

    return NextResponse.json({
      totalLpns: lpns.length,
      totalQty: lpns.reduce((s, l) => s + l.quantity, 0),
      days: daily,
    });
  } catch (error) {
    console.error('Error fetching inbound report:', error);
    return NextResponse.json({ error: 'Failed to fetch inbound report' }, { status: 500 });
  }
}
