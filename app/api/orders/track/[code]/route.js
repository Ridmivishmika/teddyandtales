import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';

export async function GET(request, { params }) {
  try {
    await connectDB();
    const code = decodeURIComponent(params.code || '').trim();

    if (!code) {
      return NextResponse.json({ message: 'Tracking code or order number is required' }, { status: 400 });
    }

    const order = await Order.findOne({
      $or: [
        { orderNumber: { $regex: new RegExp(`^${code}$`, 'i') } },
        { trackingNumber: { $regex: new RegExp(`^${code}$`, 'i') } },
      ],
    }).lean();

    if (!order) {
      return NextResponse.json({ message: 'Order not found with the provided code.' }, { status: 404 });
    }

    return NextResponse.json({
      ...order,
      id: order._id.toString(),
    });
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
