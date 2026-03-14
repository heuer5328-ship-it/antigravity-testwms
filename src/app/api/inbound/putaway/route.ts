import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { taskId } = body;

    if (!taskId) {
      return NextResponse.json({ error: 'taskId is required' }, { status: 400 });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { lpn: true },
    });

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Move LPN to destination location and set AVAILABLE
    await prisma.lpn.update({
      where: { id: task.lpnId },
      data: {
        locationId: task.destLocId,
        status: 'AVAILABLE',
      },
    });

    // Complete the task
    await prisma.task.update({
      where: { id: taskId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error completing putaway:', error);
    return NextResponse.json({ error: 'Failed to complete putaway' }, { status: 500 });
  }
}
