import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { serializeOrder } from '@/lib/orderUtils';

export async function GET(request, { params }) {
  try {
    const { code: rawCode } = await params;
    const code = decodeURIComponent(rawCode || '').trim();

    if (!code) {
      return NextResponse.json({ message: 'Tracking code or order number is required' }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { id: code },
          { orderNumber: { equals: code, mode: 'insensitive' } },
          { trackingNumber: { equals: code, mode: 'insensitive' } },
        ],
      },
    });

    if (!order) {
      return NextResponse.json({ message: 'Order not found with the provided code.' }, { status: 404 });
    }

    return NextResponse.json(serializeOrder(order));
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
