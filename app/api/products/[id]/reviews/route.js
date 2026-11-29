import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import ProductReview from '@/models/ProductReview';

export async function GET(request, { params }) {
  try {
    await connectDB();
    const reviews = await ProductReview.find({
      productId: params.id,
      isApproved: true,
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      reviews.map((r) => ({
        ...r,
        id: r._id.toString(),
      }))
    );
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
