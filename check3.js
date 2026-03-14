const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.lpn.updateMany({ 
    where: { status: 'HOLD' }, 
    data: { status: 'AVAILABLE' } 
  });
  console.log(`Updated ${count.count} HOLD LPNs to AVAILABLE for testing.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
