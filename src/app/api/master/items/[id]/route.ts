import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, description, price, vendorCode, shelfLifeDays, uom, qtyPerBox } = body;

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const existingInfo = await prisma.item.findUnique({ where: { id } });
    if (!existingInfo) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    let vendorId: string | null = null;
    if (vendorCode) {
      const vendor = await prisma.vendor.findUnique({ where: { code: vendorCode } });
      if (!vendor) {
        return NextResponse.json({ error: `Vendor "${vendorCode}" not found` }, { status: 404 });
      }
      vendorId = vendor.id;
    }

    const item = await prisma.item.update({
      where: { id },
      data: {
        name,
        description: description || null,
        price: price !== undefined && price !== null ? Number(price) : null,
        uom: uom === 'BOX' ? 'BOX' : 'EA',
        qtyPerBox: qtyPerBox !== undefined && qtyPerBox !== null ? Number(qtyPerBox) : null,
        shelfLifeDays: shelfLifeDays !== undefined && shelfLifeDays !== null ? Number(shelfLifeDays) : null,
        vendorId: vendorId,
      },
      include: { vendor: true },
    });

    return NextResponse.json(item);
  } catch (error) {
    console.error('Error updating item:', error);
    return NextResponse.json({ error: 'Failed to update item' }, { status: 500 });
  }
}
