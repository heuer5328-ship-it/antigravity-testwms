import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding initial WMS data...')

  // 0. Vendors
  const vendor1 = await prisma.vendor.upsert({
    where: { code: 'V-1001' },
    update: {},
    create: { code: 'V-1001', name: 'Tech Component Inc.', phone: '010-1234-5678' }
  })
  
  // 1. Items
  const item1 = await prisma.item.upsert({
    where: { sku: 'SKU-1001' },
    update: {},
    create: { sku: 'SKU-1001', name: 'Widget A', description: 'Standard Widget', price: 15.5, vendorId: vendor1.id },
  })
  const item2 = await prisma.item.upsert({
    where: { sku: 'SKU-1002' },
    update: {},
    create: { sku: 'SKU-1002', name: 'Widget B', description: 'Premium Widget', price: 30.0, vendorId: vendor1.id },
  })

  // 2. Locations
  const dockRecv = await prisma.location.upsert({
    where: { name: 'RECV-DOCK' },
    update: {},
    create: { name: 'RECV-DOCK', type: 'DOCK', zone: 'RECEIVING' },
  })
  const dockShip = await prisma.location.upsert({
    where: { name: 'SHIP-DOCK' },
    update: {},
    create: { name: 'SHIP-DOCK', type: 'DOCK', zone: 'SHIPPING' },
  })
  const locA01 = await prisma.location.upsert({
    where: { name: 'A-01-01' },
    update: {},
    create: { name: 'A-01-01', type: 'RACK', zone: 'Zone A' },
  })
  const locA02 = await prisma.location.upsert({
    where: { name: 'A-01-02' },
    update: {},
    create: { name: 'A-01-02', type: 'RACK', zone: 'Zone A' },
  })
  const locB01 = await prisma.location.upsert({
    where: { name: 'B-01-01' },
    update: {},
    create: { name: 'B-01-01', type: 'RACK', zone: 'Zone B' },
  })

  // 3. LPNs (Inventory)
  const lpn1 = await prisma.lpn.upsert({
    where: { lpnCode: 'LPN-2024001' },
    update: {},
    create: { lpnCode: 'LPN-2024001', itemId: item1.id, locationId: locA01.id, quantity: 50, status: 'AVAILABLE' },
  })
  const lpn2 = await prisma.lpn.upsert({
    where: { lpnCode: 'LPN-2024002' },
    update: {},
    create: { lpnCode: 'LPN-2024002', itemId: item2.id, locationId: locA02.id, quantity: 20, status: 'AVAILABLE' },
  })
  const lpn3 = await prisma.lpn.upsert({
    where: { lpnCode: 'LPN-2024003' },
    update: {},
    create: { lpnCode: 'LPN-2024003', itemId: item1.id, locationId: dockRecv.id, quantity: 100, status: 'HOLD' },
  })

  // 4. Tasks (Put-away Task Example)
  await prisma.task.create({
    data: {
      taskType: 'PUTAWAY',
      status: 'PENDING',
      lpnId: lpn3.id,
      sourceLocId: dockRecv.id,
      destLocId: locB01.id,
      quantity: 100
    }
  })

  // 5. Orders
  const order1 = await prisma.order.upsert({
    where: { orderNumber: 'ORD-2024-001' },
    update: {},
    create: {
      orderNumber: 'ORD-2024-001',
      customer: 'Retail Store 1',
      status: 'NEW',
      lines: {
        create: [
          { itemId: item1.id, reqQty: 10 },
          { itemId: item2.id, reqQty: 5 }
        ]
      }
    }
  })

  console.log('Seeding completed successfully.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
