import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const locations = await prisma.location.findMany({
      orderBy: { name: 'asc' },
      include: {
        lpns: {
          include: {
            item: true
          }
        }
      }
    });
    
    // Flattening for UI display
    const flatInventory = [];
    for (const loc of locations) {
      if (loc.lpns.length === 0) {
        flatInventory.push({
          id: `empty-${loc.id}`,
          locationName: loc.name,
          locationStatus: loc.status,
          lpnCode: '-',
          itemSku: '-',
          itemName: '-',
          itemUom: 'EA',
          itemQtyPerBox: null,
          quantity: 0,
          status: '-',
          receivedDate: null,
          expiryDate: null,
        });
      } else {
        for (const lpn of loc.lpns) {
          flatInventory.push({
            id: lpn.id,
            locationName: loc.name,
            locationStatus: loc.status,
            lpnCode: lpn.lpnCode,
            itemSku: lpn.item.sku,
            itemName: lpn.item.name,
            itemUom: lpn.item.uom,
            itemQtyPerBox: lpn.item.qtyPerBox,
            quantity: lpn.quantity,
            status: lpn.status,
            receivedDate: (lpn as any).receivedDate || null,
            expiryDate: (lpn as any).expiryDate || null,
          });
        }
      }
    }

    return NextResponse.json(flatInventory);
  } catch (error) {
    console.error('Error fetching inventory:', error);
    return NextResponse.json({ error: 'Failed to fetch inventory' }, { status: 500 });
  }
}
