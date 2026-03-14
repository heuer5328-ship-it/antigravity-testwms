const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const newOrders = await prisma.order.findMany({ 
    where: { status: 'NEW' }, 
    include: { lines: { include: { item: true } } }
  });
  console.log('NEW Orders (First 2):', JSON.stringify(newOrders.slice(0, 2), null, 2));
  
  const shipDock = await prisma.location.findFirst({ where: { zone: 'SHIPPING' } });
  console.log('SHIP-DOCK Location:', shipDock);
  
  const lpns = await prisma.lpn.findMany({ 
    where: { status: 'AVAILABLE', quantity: { gt: 0 } }, 
    include: { item: true, location: true },
    take: 5
  });
  console.log('AVAILABLE LPNs (First 5):', JSON.stringify(lpns, null, 2));

  // See if there's any LPN for the first NEW order item
  if (newOrders.length > 0) {
    const firstLine = newOrders[0].lines[0];
    if (firstLine) {
        const matchingLpns = await prisma.lpn.findMany({
            where: {
                itemId: firstLine.itemId,
                status: 'AVAILABLE',
                quantity: { gt: 0 },
                location: { status: 'AVAILABLE' }
            },
            include: { location: true }
        });
        console.log(`Matching LPNs for item ${firstLine.itemId} (SKU: ${firstLine.item.sku}):`, matchingLpns.length);
    }
  }


}
main().catch(console.error).finally(() => prisma.$disconnect());
