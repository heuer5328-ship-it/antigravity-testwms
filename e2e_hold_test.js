const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runE2E() {
  console.log('--- Starting E2E Data Check for Location Hold ---');
  
  // Cleanup previous stuck data
  await prisma.task.deleteMany({ where: { order: { orderNumber: 'E2E-ORD-001' } } });
  await prisma.orderLine.deleteMany({ where: { order: { orderNumber: 'E2E-ORD-001' } } });
  await prisma.order.deleteMany({ where: { orderNumber: 'E2E-ORD-001' } });
  await prisma.lpn.deleteMany({ where: { location: { name: 'E2E-HOLD-LOC' } } });
  await prisma.location.deleteMany({ where: { name: 'E2E-HOLD-LOC' } });

  // 1. Setup Data using Prisma
  const loc = await prisma.location.create({
    data: { name: 'E2E-HOLD-LOC', type: 'RACK', status: 'HOLD' }
  });
  console.log(`[Setup] Created Location: ${loc.name} with status: HOLD`);

  const item = await prisma.item.create({
    data: { name: 'E2E Item', sku: `E2E-SKU-${Date.now()}`, uom: 'EA' }
  });
  
  const lpn = await prisma.lpn.create({
    data: {
      lpnCode: 'E2E-LPN-001',
      itemId: item.id,
      locationId: loc.id,
      quantity: 50,
      status: 'AVAILABLE',
      receivedDate: new Date()
    }
  });
  console.log(`[Setup] Created Inventory LPN: ${lpn.lpnCode} (Qty: 50) at Location: ${loc.name}`);

  // 1. Setup Data using Prisma
  const order = await prisma.order.create({
    data: {
      orderNumber: 'E2E-ORD-001',
      customer: 'E2E Test Customer',
      status: 'NEW',
      orderType: 'NORMAL',
      lines: {
        create: [{ itemId: item.id, reqQty: 10 }]
      }
    },
    include: { lines: true }
  });
  console.log(`[Setup] Created Outbound Order: ${order.orderNumber} needing 10 units of ${item.sku}`);

  // 2. Test 1: Attempt Allocation while Location is HOLD
  console.log('\n[Test 1] Attempting Wave Allocation while location is HOLD...');
  let res = await fetch('http://localhost:3000/api/orders/allocate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderIds: [order.id], strategy: 'FIFO' })
  });
  let data = await res.json();
  
  // Refresh order status
  let updatedOrder = await prisma.order.findUnique({ where: { id: order.id } });
  if (updatedOrder.status === 'NEW') {
    console.log(`✅ PASS: Order status is still NEW. Allocation correctly bypassed the HOLD location.`);
  } else {
    console.error(`❌ FAIL: Order status changed to ${updatedOrder.status}. Allocation bypassed HOLD restriction!`);
  }

  // 3. Update Location to AVAILABLE via API
  console.log('\n[Test 2] Un-holding the location via API (changing to AVAILABLE)...');
  await fetch('http://localhost:3000/api/master/locations', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: loc.id, status: 'AVAILABLE' })
  });
  
  const updatedLoc = await prisma.location.findUnique({ where: { id: loc.id } });
  console.log(`[Verify] Location status is now: ${updatedLoc.status}`);

  // 4. Test 3: Attempt Allocation again
  console.log('\n[Test 3] Attempting Wave Allocation again...');
  res = await fetch('http://localhost:3000/api/orders/allocate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderIds: [order.id], strategy: 'FIFO' })
  });
  data = await res.json();

  updatedOrder = await prisma.order.findUnique({ where: { id: order.id } });
  if (updatedOrder.status === 'ALLOCATED') {
    console.log(`✅ PASS: Order status successfully changed to ALLOCATED. Allocation succeeded.`);
    const pickTasks = await prisma.task.findMany({ where: { orderId: order.id, taskType: 'PICKING' } });
    console.log(`✅ PASS: Generated ${pickTasks.length} Picking Task(s).`);
  } else {
    console.error(`❌ FAIL: Order status is ${updatedOrder.status}. Allocation failed even though location is AVAILABLE.`);
  }

  // 5. Cleanup
  console.log('\n[Cleanup] Removing E2E test data...');
  await prisma.task.deleteMany({ where: { orderId: order.id } });
  await prisma.orderLine.deleteMany({ where: { orderId: order.id } });
  await prisma.order.delete({ where: { id: order.id } });
  await prisma.lpn.deleteMany({ where: { locationId: loc.id } });
  await prisma.location.delete({ where: { id: loc.id } });
  console.log('--- E2E Data Check Complete ---');
}

runE2E().catch(console.error).finally(() => prisma.$disconnect());
