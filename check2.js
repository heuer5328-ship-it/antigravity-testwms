const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const lpns1003 = await prisma.lpn.findMany({
    where: { item: { sku: 'SKU-1003' } },
    include: { location: true, item: true }
  });
  console.log('All LPNs for SKU-1003:', JSON.stringify(lpns1003, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
