import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest, serializeUser } from '@/lib/auth';

export async function GET(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.userId },
    });
    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(serializeUser(user));
  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to fetch user profile' },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      firstName,
      lastName,
      email,
      phone,
      phoneNumber,
      address,
      city,
      postalCode,
      country,
      nationality,
    } = body;

    const resolvedName = (name || [firstName, lastName].filter(Boolean).join(' ')).trim();
    const resolvedPhone = phone !== undefined ? phone : phoneNumber;
    const resolvedCountry = country !== undefined ? country : nationality;

    const updateData = {};
    if (resolvedName) updateData.name = resolvedName;
    if (email) updateData.email = email.trim().toLowerCase();
    if (resolvedPhone !== undefined) updateData.phone = resolvedPhone || '';
    if (address !== undefined) updateData.address = address || '';
    if (city !== undefined) updateData.city = city || '';
    if (postalCode !== undefined) updateData.postalCode = postalCode || '';
    if (resolvedCountry !== undefined) updateData.country = resolvedCountry || '';

    const updatedUser = await prisma.user.update({
      where: { id: authUser.userId },
      data: updateData,
    });

    return NextResponse.json(serializeUser(updatedUser));
  } catch (error) {
    console.error('Update profile error:', error);
    if (error.code === 'P2025') {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }
    return NextResponse.json(
      { message: error.message || 'Failed to update user profile' },
      { status: 500 }
    );
  }
}
