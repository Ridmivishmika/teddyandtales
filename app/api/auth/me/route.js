import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { getUserFromRequest, serializeUser } from '@/lib/auth';

export async function GET(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const user = await User.findById(authUser.userId).select('-password');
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

    await connectDB();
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

    const updatedUser = await User.findByIdAndUpdate(
      authUser.userId,
      {
        ...(resolvedName && { name: resolvedName }),
        ...(email && { email: email.trim().toLowerCase() }),
        ...(resolvedPhone !== undefined && { phone: resolvedPhone || '' }),
        ...(address !== undefined && { address: address || '' }),
        ...(city !== undefined && { city }),
        ...(postalCode !== undefined && { postalCode }),
        ...(resolvedCountry !== undefined && { country: resolvedCountry || '' }),
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(serializeUser(updatedUser));
  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to update user profile' },
      { status: 500 }
    );
  }
}
