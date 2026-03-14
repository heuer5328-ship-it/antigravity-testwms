import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET: List all locations
export async function GET() {
  try {
    const locations = await prisma.location.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { lpns: true } },
      },
    });
    return NextResponse.json(locations);
  } catch (error) {
    console.error('Error fetching locations:', error);
    return NextResponse.json({ error: 'Failed to fetch locations' }, { status: 500 });
  }
}

// POST: Create a new location
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, type, zone } = body;

    if (!name || !type) {
      return NextResponse.json({ error: 'name and type are required' }, { status: 400 });
    }

    const existing = await prisma.location.findUnique({ where: { name } });
    if (existing) {
      return NextResponse.json({ error: `Location "${name}" already exists` }, { status: 409 });
    }

    const location = await prisma.location.create({
      data: { name, type, zone: zone || null },
    });

    return NextResponse.json(location, { status: 201 });
  } catch (error) {
    console.error('Error creating location:', error);
    return NextResponse.json({ error: 'Failed to create location' }, { status: 500 });
  }
}

// DELETE: Delete a location
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    // Check if location has LPNs
    const loc = await prisma.location.findUnique({ where: { id }, include: { _count: { select: { lpns: true } } } });
    if (!loc) return NextResponse.json({ error: 'Location not found' }, { status: 404 });
    if (loc._count.lpns > 0) {
      return NextResponse.json({ error: `Cannot delete — ${loc._count.lpns} LPN(s) in this location` }, { status: 400 });
    }

    await prisma.location.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting location:', error);
    return NextResponse.json({ error: 'Failed to delete location' }, { status: 500 });
  }
}

// PUT: Update location status
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json({ error: 'id and status are required' }, { status: 400 });
    }

    if (!['AVAILABLE', 'HOLD'].includes(status)) {
      return NextResponse.json({ error: 'invalid status' }, { status: 400 });
    }

    const updated = await prisma.location.update({
      where: { id },
      data: { status }
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating location:', error);
    return NextResponse.json({ error: 'Failed to update location' }, { status: 500 });
  }
}
