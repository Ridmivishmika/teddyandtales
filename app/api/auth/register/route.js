import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashPassword, signToken, serializeUser } from '@/lib/auth';

export async function POST(request) {
  try {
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

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return NextResponse.json(
        { message: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);

    const userCount = await prisma.user.count();
    const role = userCount === 0 ? 'Admin' : 'User';

    const user = await prisma.user.create({
      data: {
        name: fullName,
        email: normalizedEmail,
        password: hashedPassword,
        phone: phone || phoneNumber || '',
        address: address || '',
        postalCode: postalCode || zipCode || '',
        country: country || nationality || '',
        role,
      },
    });

    const token = signToken(user);

    return NextResponse.json(
      {
        token,
        user: serializeUser(user),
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
