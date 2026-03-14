import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { lpnCode, status } = body;

    if (!lpnCode || !status) {
      return NextResponse.json({ error: 'lpnCode and status are required' }, { status: 400 });
    }

    const validStatuses = ['AVAILABLE', 'HOLD', 'ALLOCATED', 'SHIPPED'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` }, { status: 400 });
    }

    const lpn = await prisma.lpn.findUnique({ where: { lpnCode } });
    if (!lpn) {
      return NextResponse.json({ error: `LPN "${lpnCode}" not found` }, { status: 404 });
    }

    await prisma.lpn.update({
      where: { lpnCode },
      data: { status },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating LPN status:', error);
    return NextResponse.json({ error: 'Failed to update LPN status' }, { status: 500 });
  }
}
