import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import { getUserFromRequest } from '@/lib/auth';

function generateOrderNumber() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomChars = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TNT-${dateStr}-${randomChars}`;
}

export async function GET(request) {
  try {
    const authUser = getUserFromRequest(request);
    if (!authUser || authUser.role !== 'Admin') {
      return NextResponse.json({ message: 'Forbidden. Admin role required.' }, { status: 403 });
    }

    await connectDB();
    const orders = await Order.find().sort({ createdAt: -1 }).lean();

    return NextResponse.json(
      orders.map((o) => ({
        ...o,
        id: o._id.toString(),
      }))
    );
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const body = await request.json();
    const authUser = getUserFromRequest(request);

    const {
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      items,
      subtotal,
      shippingFee,
      discount,
      totalAmount,
      total,
      paymentMethod,
      notes,
    } = body;

    if (!customerName || !customerEmail || !customerPhone) {
      return NextResponse.json(
        { message: 'Customer name, email, and phone number are required.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: 'At least one order item is required.' },
        { status: 400 }
      );
    }

    const orderNumber = generateOrderNumber();
    const calculatedTotal = totalAmount !== undefined ? totalAmount : (total || 0);

    const order = await Order.create({
      orderNumber,
      userId: authUser ? authUser.userId : null,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      customerPhone: customerPhone.trim(),
      shippingAddress: shippingAddress || {},
      items: items.map((i) => ({
        productId: i.productId || (i.id && i.id.match(/^[0-9a-fA-F]{24}$/) ? i.id : null),
        title: i.title || i.name || 'Stationery Item',
        price: parseFloat(i.price || 0),
        quantity: parseInt(i.quantity || 1, 10),
        imageUrl: i.imageUrl || i.image || '',
        variant: i.variant || '',
      })),
      subtotal: parseFloat(subtotal || calculatedTotal),
      shippingFee: parseFloat(shippingFee || 0),
      discount: parseFloat(discount || 0),
      totalAmount: parseFloat(calculatedTotal),
      paymentMethod: paymentMethod || 'cod',
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
      notes: notes || '',
    });

    // Automatically decrement product stock for ordered items
    for (const item of items) {
      if (item.productId || (item.id && item.id.match(/^[0-9a-fA-F]{24}$/))) {
        const prodId = item.productId || item.id;
        await Product.findByIdAndUpdate(prodId, {
          $inc: { stockQuantity: -Math.abs(parseInt(item.quantity || 1, 10)) },
        }).catch(() => {});
      }
    }

    return NextResponse.json(
      {
        ...order.toJSON(),
        id: order._id.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to create order' },
      { status: 500 }
    );
  }
}
