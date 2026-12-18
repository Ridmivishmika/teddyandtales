import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { customerName, rating, comment } = body;

    if (!customerName || !rating || !comment) {
      return NextResponse.json(
        { message: 'Name, rating, and comment are required' },
        { status: 400 }
      );
    }

    const authUser = getUserFromRequest(request);

    const review = await prisma.productReview.create({
      data: {
        productId: id,
        userId: authUser ? authUser.userId : null,
        customerName: customerName.trim(),
        rating: Math.min(5, Math.max(1, parseInt(rating, 10))),
        comment: comment.trim(),
        isApproved: true,
      },
    });

    const allReviews = await prisma.productReview.findMany({
      where: { productId: id, isApproved: true },
    });
    const count = allReviews.length;
    const avg = count > 0 ? allReviews.reduce((acc, r) => acc + r.rating, 0) / count : 0;

    await prisma.product.update({
      where: { id },
      data: {
        ratings: {
          average: parseFloat(avg.toFixed(1)),
          count,
        },
      },
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error('Submit review error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
