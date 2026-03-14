import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { lpnCode, adjustmentType, quantity, reason } = body;

    if (!lpnCode || !adjustmentType || quantity === undefined || quantity === null) {
      return NextResponse.json({ error: 'lpnCode, adjustmentType, and quantity are required' }, { status: 400 });
    }

    if (!['INCREASE', 'DECREASE', 'SET'].includes(adjustmentType)) {
      return NextResponse.json({ error: 'adjustmentType must be INCREASE, DECREASE, or SET' }, { status: 400 });
    }

    if (typeof quantity !== 'number' || quantity < 0) {
      return NextResponse.json({ error: 'quantity must be a non-negative number' }, { status: 400 });
    }

    const lpn = await prisma.lpn.findUnique({
      where: { lpnCode },
      include: { item: true, location: true },
    });

    if (!lpn) {
      return NextResponse.json({ error: `LPN "${lpnCode}" not found` }, { status: 404 });
    }

    let newQuantity: number;
    if (adjustmentType === 'INCREASE') {
      newQuantity = lpn.quantity + quantity;
    } else if (adjustmentType === 'DECREASE') {
      newQuantity = lpn.quantity - quantity;
      if (newQuantity < 0) {
        return NextResponse.json({ error: `Cannot decrease below 0. Current quantity: ${lpn.quantity}` }, { status: 400 });
      }
    } else {
      // SET
      newQuantity = quantity;
    }

    const updated = await prisma.lpn.update({
      where: { lpnCode },
      data: { quantity: newQuantity },
      include: { item: true, location: true },
    });

    return NextResponse.json({
      success: true,
      lpnCode: updated.lpnCode,
      previousQuantity: lpn.quantity,
      newQuantity: updated.quantity,
      adjustmentType,
      reason: reason || '',
      itemUom: lpn.item.uom,
      itemQtyPerBox: lpn.item.qtyPerBox,
    });
  } catch (error) {
    console.error('Error adjusting inventory:', error);
    return NextResponse.json({ error: 'Failed to adjust inventory' }, { status: 500 });
  }
}
