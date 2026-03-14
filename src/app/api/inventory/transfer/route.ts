import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { lpnCode, toLocationName } = body;

    if (!lpnCode || !toLocationName) {
      return NextResponse.json({ error: 'lpnCode and toLocationName are required' }, { status: 400 });
    }

    const lpn = await prisma.lpn.findUnique({ where: { lpnCode } });
    if (!lpn) {
      return NextResponse.json({ error: `LPN "${lpnCode}" not found` }, { status: 404 });
    }

    const toLocation = await prisma.location.findUnique({ where: { name: toLocationName } });
    if (!toLocation) {
      return NextResponse.json({ error: `Location "${toLocationName}" not found` }, { status: 404 });
    }

    await prisma.lpn.update({
      where: { lpnCode },
      data: { locationId: toLocation.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error transferring LPN:', error);
    return NextResponse.json({ error: 'Failed to transfer LPN' }, { status: 500 });
  }
}
