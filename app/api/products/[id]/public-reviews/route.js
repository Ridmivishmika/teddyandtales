import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import ProductReview from '@/models/ProductReview';
import Product from '@/models/Product';
import { getUserFromRequest } from '@/lib/auth';

export async function POST(request, { params }) {
  try {
    await connectDB();
    const body = await request.json();
    const { customerName, rating, comment } = body;

    if (!customerName || !rating || !comment) {
      return NextResponse.json(
        { message: 'Name, rating, and comment are required' },
        { status: 400 }
      );
    }

    const authUser = getUserFromRequest(request);

    const review = await ProductReview.create({
      productId: params.id,
      userId: authUser ? authUser.userId : null,
      customerName: customerName.trim(),
      rating: Math.min(5, Math.max(1, parseInt(rating, 10))),
      comment: comment.trim(),
      isApproved: true,
    });

    // Update product ratings average and count
    const allReviews = await ProductReview.find({ productId: params.id, isApproved: true });
    const count = allReviews.length;
    const avg = count > 0 ? allReviews.reduce((acc, r) => acc + r.rating, 0) / count : 0;

    await Product.findByIdAndUpdate(params.id, {
      ratings: {
        average: parseFloat(avg.toFixed(1)),
        count,
      },
    });

    return NextResponse.json(
      {
        ...review.toJSON(),
        id: review._id.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Submit review error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
