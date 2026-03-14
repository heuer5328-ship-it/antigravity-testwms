const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Starting data backfill for null dates...');

    // 1. Purchase Orders
    const pos = await prisma.purchaseOrder.findMany({
        where: {
            OR: [
                { expectedDate: null },
                { orderDate: null },
                { processingDate: null }
            ]
        }
    });

    console.log(`Found ${pos.length} Purchase Orders with missing dates.`);
    let poUpdates = 0;
    for (const po of pos) {
        await prisma.purchaseOrder.update({
            where: { id: po.id },
            data: {
                expectedDate: po.expectedDate || po.createdAt,
                orderDate: po.orderDate || po.createdAt,
                processingDate: po.processingDate || po.createdAt,
            }
        });
        poUpdates++;
    }
    console.log(`Updated ${poUpdates} Purchase Orders.`);

    // 2. Orders
    const orders = await prisma.order.findMany({
        where: {
            OR: [
                { requestedDate: null },
                { orderDate: null },
                { processingDate: null }
            ]
        }
    });

    console.log(`Found ${orders.length} Orders with missing dates.`);
    let orderUpdates = 0;
    for (const order of orders) {
        await prisma.order.update({
            where: { id: order.id },
            data: {
                requestedDate: order.requestedDate || order.createdAt,
                orderDate: order.orderDate || order.createdAt,
                processingDate: order.processingDate || order.createdAt,
            }
        });
        orderUpdates++;
    }
    console.log(`Updated ${orderUpdates} Orders.`);

    console.log('Backfill complete!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
