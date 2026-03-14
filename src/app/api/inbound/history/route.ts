import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const dateType = searchParams.get('dateType') || 'expectedDate'; // orderDate, processingDate, expectedDate
    const startDateStr = searchParams.get('startDate');
    const endDateStr = searchParams.get('endDate');

    // Build the query
    const whereClause: any = {};

    // 1. Status Filter (Applied to the parent PO)
    if (status) {
      whereClause.po = {
        status: status,
      };
    } else {
        // Initialize if not set to avoid nested undefined errors later
        whereClause.po = {};
    }

    // 2. Search Filter (PO Number, Vendor, Item SKU, Item Name)
    if (search) {
      whereClause.OR = [
        { po: { poNumber: { contains: search } } },
        { po: { vendor: { name: { contains: search } } } },
        { po: { vendor: { code: { contains: search } } } },
        { item: { sku: { contains: search } } },
        { item: { name: { contains: search } } },
      ];
    }

    // 3. Date Filter (Applied to the parent PO)
    if (startDateStr || endDateStr) {
      const dateFilter: any = {};
      
      if (startDateStr) {
        const start = new Date(startDateStr);
        start.setHours(0, 0, 0, 0); // Start of day
        dateFilter.gte = start;
      }
      
      if (endDateStr) {
        const end = new Date(endDateStr);
        end.setHours(23, 59, 59, 999); // End of day
        dateFilter.lte = end;
      }

      // Apply to the selected dateType field on the parent PO
      if (dateType === 'orderDate' || dateType === 'processingDate' || dateType === 'expectedDate') {
        whereClause.po[dateType] = dateFilter;
      }
    }

    // Clean up empty po obj if no status or date filters were added
    if (Object.keys(whereClause.po).length === 0) {
        delete whereClause.po;
    }

    // Fetch PurchaseOrderLines (Flat structure)
    const lines = await prisma.purchaseOrderLine.findMany({
      where: whereClause,
      include: {
        po: {
          include: {
            vendor: true,
          }
        },
        item: true,
      },
      orderBy: {
        po: {
          expectedDate: 'desc',
        }
      },
      take: 500, // Limit to 500 records for performance
    });

    // Flatten for UI
    const result = lines.map((line: any) => ({
        id: line.id,
        poId: line.poId,
        poNumber: line.po.poNumber,
        status: line.po.status,
        orderDate: line.po.orderDate,
        processingDate: line.po.processingDate,
        expectedDate: line.po.expectedDate,
        vendorId: line.po.vendorId,
        vendorCode: line.po.vendor.code,
        vendorName: line.po.vendor.name,
        itemId: line.itemId,
        itemSku: line.item.sku,
        itemName: line.item.name,
        itemUom: line.item.uom,
        itemQtyPerBox: line.item.qtyPerBox,
        orderedQty: line.orderedQty,
        receivedQty: line.receivedQty,
        createdAt: line.createdAt
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching inbound history:', error);
    return NextResponse.json({ error: 'Failed to fetch inbound history' }, { status: 500 });
  }
}
