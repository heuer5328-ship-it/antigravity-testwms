import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    // 1. Inbound (오늘은 단순화하여 수신 대기열 상태로 집계)
    const inboundLpns = await prisma.lpn.count({
      where: {
        location: { zone: 'RECEIVING' }
      }
    });

    // 2. Capacity: 전체 Rack 중 재고가 있는 Location 비율 (단순계산)
    const totalRacks = await prisma.location.count({
      where: { type: 'RACK' }
    });
    
    // 단순 무식하게 group by 나 distinct 로케이션 사용 (LPN이 있는 Location들)
    const occupiedRacks = await prisma.lpn.groupBy({
      by: ['locationId'],
      where: {
        location: { type: 'RACK' }
      }
    });
    const capaPercent = totalRacks > 0 ? Math.round((occupiedRacks.length / totalRacks) * 100) : 0;

    // 3. Pending Tasks
    const pendingTasks = await prisma.task.count({
      where: { status: 'PENDING' }
    });

    // 4. Shipped Orders
    const shippedOrders = await prisma.order.count({
      where: { status: 'SHIPPED' }
    });

    // 5. Recent Tasks 
    const recentTasks = await prisma.task.findMany({
      take: 3,
      orderBy: { createdAt: 'desc' },
      include: {
        lpn: true,
        sourceLoc: true,
        destLoc: true
      }
    });

    return NextResponse.json({
      inboundLpns,
      capaPercent,
      pendingTasks,
      shippedOrders,
      recentTasks,
    });
  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    return NextResponse.json({ error: 'Failed to fetch summary' }, { status: 500 });
  }
}
