import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const orders = await Order.find({
      $or: [{ userId: authUser.userId }, { customerEmail: authUser.email.toLowerCase() }],
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      orders.map((o) => ({
        ...o,
        id: o._id.toString(),
      }))
    );
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
