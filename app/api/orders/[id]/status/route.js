import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { serializeOrder } from '@/lib/orderUtils';
import { sendBuyerOrderStatusEmail } from '@/lib/email';

export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const authUser = getUserFromRequest(request);
    if (!authUser || authUser.role !== 'Admin') {
      return NextResponse.json({ message: 'Forbidden. Admin role required.' }, { status: 403 });
    }

    const body = await request.json();
    const { orderStatus, paymentStatus, trackingNumber, shippingCarrier, trackingUrl } = body;

    const updateData = {};
    if (orderStatus) updateData.orderStatus = orderStatus;
    if (paymentStatus) updateData.paymentStatus = paymentStatus;
    if (trackingNumber !== undefined) updateData.trackingNumber = trackingNumber;
    if (shippingCarrier !== undefined) updateData.shippingCarrier = shippingCarrier;
    if (trackingUrl !== undefined) updateData.trackingUrl = trackingUrl;

    const updated = await prisma.order.update({
      where: { id },
      data: updateData,
    });

    await sendBuyerOrderStatusEmail(updated);

    return NextResponse.json(serializeOrder(updated));
  } catch (error) {
    if (error.code === 'P2025') {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
