import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Category from '@/models/Category';
import { getUserFromRequest } from '@/lib/auth';

export async function GET() {
  try {
    await connectDB();
    const categories = await Category.find({ isActive: true }).sort({ name: 1 }).lean();
    return NextResponse.json(
      categories.map((c) => ({
        ...c,
        id: c._id.toString(),
      }))
    );
  } catch (error) {
    console.error('Fetch categories error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser || authUser.role !== 'Admin') {
      return NextResponse.json({ message: 'Forbidden. Admin role required.' }, { status: 403 });
    }

    await connectDB();
    const body = await request.json();
    const { name, description, imageUrl } = body;

    if (!name) {
      return NextResponse.json({ message: 'Category name is required' }, { status: 400 });
    }

    const existing = await Category.findOne({ name: name.trim() });
    if (existing) {
      return NextResponse.json({ message: 'Category with this name already exists' }, { status: 409 });
    }

    const category = await Category.create({
      name: name.trim(),
      description: description || '',
      imageUrl: imageUrl || '',
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('Create category error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to create category' },
      { status: 500 }
    );
  }
}
