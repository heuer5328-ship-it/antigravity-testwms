import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lpnCode = searchParams.get('lpnCode');
    const sku = searchParams.get('sku');
    const location = searchParams.get('location');
    const status = searchParams.get('status');

    const whereClause: any = {};

    if (lpnCode) {
      whereClause.lpnCode = { contains: lpnCode };
    }

    if (sku) {
      whereClause.item = {
        is: {
          sku: { contains: sku }
        }
      };
    }

    if (location) {
      whereClause.location = {
        is: {
          name: { contains: location }
        }
      };
    }

    if (status && status !== 'ALL') {
      whereClause.status = status;
    }

    const lpns = await prisma.lpn.findMany({
      where: whereClause,
      include: {
        item: true,
        location: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200 // Limit results to prevent massive payloads if no filters applied
    });

    return NextResponse.json(lpns);
  } catch (error) {
    console.error('Error fetching inventory attributes:', error);
    return NextResponse.json({ error: 'Failed to fetch inventory attributes' }, { status: 500 });
  }
}
