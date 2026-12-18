import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    return NextResponse.json(categories);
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

    const body = await request.json();
    const { name, description, imageUrl } = body;

    if (!name) {
      return NextResponse.json({ message: 'Category name is required' }, { status: 400 });
    }

    const trimmedName = name.trim();
    const existing = await prisma.category.findUnique({
      where: { name: trimmedName },
    });
    if (existing) {
      return NextResponse.json({ message: 'Category with this name already exists' }, { status: 409 });
    }

    const category = await prisma.category.create({
      data: {
        name: trimmedName,
        description: description || '',
        imageUrl: imageUrl || '',
      },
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
