const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    console.log('Purchase Orders:', JSON.stringify(await prisma.purchaseOrder.findMany({ select: { id: true, poNumber: true, expectedDate: true, status: true, lines: true } }), null, 2));
    console.log('Orders:', JSON.stringify(await prisma.order.findMany({ select: { id: true, orderNumber: true, requestedDate: true, status: true, lines: true } }), null, 2));
}
main().catch(console.error).finally(()=>prisma.$disconnect());
