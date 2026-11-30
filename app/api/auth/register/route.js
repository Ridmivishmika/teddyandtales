import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { hashPassword, signToken } from '@/lib/auth';

export async function POST(request) {
  try {
    await connectDB();
    const body = await request.json();
    const {
      name,
      firstName,
      lastName,
      email,
      password,
      phone,
      phoneNumber,
      address,
      zipCode,
      postalCode,
      nationality,
      country,
    } = body;

    const fullName = (name || [firstName, lastName].filter(Boolean).join(' ')).trim();

    if (!fullName || !email || !password) {
      return NextResponse.json(
        { message: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return NextResponse.json(
        { message: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);

    // If this is the very first user in the database, promote to Admin
    const userCount = await User.countDocuments();
    const role = userCount === 0 ? 'Admin' : 'User';

    const user = await User.create({
      name: fullName,
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      phone: phone || phoneNumber || '',
      address: address || '',
      postalCode: postalCode || zipCode || '',
      country: country || nationality || '',
      role,
    });

    const token = signToken(user);
    const nameParts = user.name.split(/\s+/);
    const respFirstName = firstName || nameParts[0] || 'Customer';
    const respLastName = lastName || nameParts.slice(1).join(' ') || '';

    return NextResponse.json(
      {
        token,
        user: {
          id: user._id.toString(),
          name: user.name,
          firstName: respFirstName,
          lastName: respLastName,
          email: user.email,
          role: user.role,
          phone: user.phone,
          phoneNumber: user.phone,
          address: user.address,
          postalCode: user.postalCode,
          country: user.country,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to register user' },
      { status: 500 }
    );
  }
}
