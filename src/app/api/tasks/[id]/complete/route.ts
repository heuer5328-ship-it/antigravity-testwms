import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await params;

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { lpn: { include: { item: true } } },
    });

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    if (task.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Task already completed' }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Move LPN to destination location (SHIP-DOCK) instead of destroying quantity
      await tx.lpn.update({
        where: { id: task.lpnId },
        data: { locationId: task.destLocId, status: 'AVAILABLE' }, // or keep it ALLOCATED, AVAILABLE is fine for ship dock as long as it's tracked
      });

      // 2. Update OrderLine pickQty
      if (task.orderId) {
        // Find the line that needs picking for this task's item
        const orderLines = await tx.orderLine.findMany({
          where: {
            orderId: task.orderId,
            itemId: task.lpn.itemId,
          },
        });
        
        let remainingTaskQty = task.quantity;
        for (const line of orderLines) {
          if (remainingTaskQty <= 0) break;
          const needed = line.reqQty - line.pickQty;
          if (needed > 0) {
            const addQty = Math.min(needed, remainingTaskQty);
            await tx.orderLine.update({
              where: { id: line.id },
              data: { pickQty: { increment: addQty } },
            });
            remainingTaskQty -= addQty;
          }
        }

        // 3. Check if all lines are fully picked to update Order Status
        const order = await tx.order.findUnique({
          where: { id: task.orderId },
          include: { lines: true }
        });

        if (order) {
          const isFullyPicked = order.lines.every(l => l.pickQty >= l.reqQty);
          await tx.order.update({
            where: { id: task.orderId },
            data: { status: isFullyPicked ? 'PICKED' : 'PICKING' },
          });
        }
      } else {
        // Fallback if task doesn't have orderId (older tasks)
        const orderLines = await tx.orderLine.findMany({
          where: {
            itemId: task.lpn.itemId,
            order: { status: { in: ['ALLOCATED', 'PICKING'] } },
          },
        });
        for (const line of orderLines) {
          const needed = line.reqQty - line.pickQty;
          if (needed > 0) {
            await tx.orderLine.update({
              where: { id: line.id },
              data: { pickQty: { increment: Math.min(needed, task.quantity) } },
            });
            
            // Check if fully picked for fallback
            const order = await tx.order.findUnique({
              where: { id: line.orderId },
              include: { lines: true }
            });
            if (order) {
              const isFullyPicked = order.lines.every(l => l.pickQty >= l.reqQty);
              await tx.order.update({
                where: { id: line.orderId },
                data: { status: isFullyPicked ? 'PICKED' : 'PICKING' },
              });
            }
            break;
          }
        }
      }

      // Complete the task
      await tx.task.update({
        where: { id: taskId },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error completing picking task:', error);
    return NextResponse.json({ error: 'Failed to complete task' }, { status: 500 });
  }
}
