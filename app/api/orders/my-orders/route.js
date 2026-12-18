import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { serializeOrder } from '@/lib/orderUtils';

export async function GET(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { userId: authUser.userId },
          { customerEmail: authUser.email.toLowerCase() },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(orders.map(serializeOrder));
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
