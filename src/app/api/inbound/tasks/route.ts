import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const tasks = await prisma.task.findMany({
      where: {
        taskType: 'PUTAWAY',
        status: { in: ['PENDING', 'IN_PROGRESS'] },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        lpn: { include: { item: true } },
        sourceLoc: true,
        destLoc: true,
      },
    });
    return NextResponse.json(tasks);
  } catch (error) {
    console.error('Error fetching putaway tasks:', error);
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 });
  }
}
