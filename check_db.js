const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    console.log('Purchase Orders:', await prisma.purchaseOrder.findMany({ select: { id: true, poNumber: true, expectedDate: true, orderDate: true } }));
    console.log('Orders:', await prisma.order.findMany({ select: { id: true, orderNumber: true, requestedDate: true, orderDate: true } }));
}
main().catch(console.error).finally(()=>prisma.$disconnect());
