import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const items = await prisma.item.findMany({
      orderBy: { sku: 'asc' },
      include: { vendor: true }
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching items:', error);
    return NextResponse.json({ error: 'Failed to fetch items' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sku, name, description, price, vendorCode, shelfLifeDays, uom, qtyPerBox } = body;

    if (!sku || !name) {
      return NextResponse.json({ error: 'sku and name are required' }, { status: 400 });
    }

    const existing = await prisma.item.findUnique({ where: { sku } });
    if (existing) {
      return NextResponse.json({ error: `SKU "${sku}" already exists` }, { status: 409 });
    }

    let vendorId: string | undefined;
    if (vendorCode) {
      const vendor = await prisma.vendor.findUnique({ where: { code: vendorCode } });
      if (!vendor) {
        return NextResponse.json({ error: `Vendor "${vendorCode}" not found` }, { status: 404 });
      }
      vendorId = vendor.id;
    }

    const item = await prisma.item.create({
      data: {
        sku,
        name,
        description: description || null,
        price: price ? Number(price) : null,
        uom: uom === 'BOX' ? 'BOX' : 'EA',
        qtyPerBox: qtyPerBox ? Number(qtyPerBox) : null,
        shelfLifeDays: shelfLifeDays ? Number(shelfLifeDays) : null,
        vendorId: vendorId || null,
      },
      include: { vendor: true },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error('Error creating item:', error);
    return NextResponse.json({ error: 'Failed to create item' }, { status: 500 });
  }
}
