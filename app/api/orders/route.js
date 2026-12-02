import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import { getUserFromRequest } from '@/lib/auth';
import { serializeOrder } from '@/lib/orderUtils';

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

    return NextResponse.json(orders.map(serializeOrder));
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
      shippingMethod,
      country,
      items,
      subtotal,
      shippingFee,
      shippingCost,
      discount,
      totalAmount,
      total,
      paymentMethod,
      notes,
    } = body;

    if (!customerName || !customerEmail) {
      return NextResponse.json(
        { message: 'Customer name and email are required.' },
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
    const mappedItems = items.map((i) => ({
      productId: i.productId || (i.id && i.id.match(/^[0-9a-fA-F]{24}$/) ? i.id : null),
      title: i.title || i.name || i.productName || 'Stationery Item',
      price: parseFloat(i.price !== undefined ? i.price : (i.unitPrice || 0)),
      quantity: parseInt(i.quantity || 1, 10),
      imageUrl: i.imageUrl || i.image || i.productImageUrl || '',
      variant: i.variant || '',
    }));

    const computedSubtotal = mappedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const finalSubtotal = subtotal !== undefined ? parseFloat(subtotal) : computedSubtotal;
    const finalShippingFee = shippingFee !== undefined ? parseFloat(shippingFee) : (shippingCost !== undefined ? parseFloat(shippingCost) : 0);
    const finalDiscount = parseFloat(discount || 0);
    const calculatedTotal =
      totalAmount !== undefined
        ? parseFloat(totalAmount)
        : total !== undefined
          ? parseFloat(total)
          : Math.max(0, finalSubtotal + finalShippingFee - finalDiscount);

    const normalizedAddress =
      typeof shippingAddress === 'string'
        ? { address: shippingAddress, country: country || 'United States' }
        : (shippingAddress || {});

    const order = await Order.create({
      orderNumber,
      userId: authUser ? authUser.userId : null,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      customerPhone: (customerPhone || '').trim(),
      shippingAddress: normalizedAddress,
      shippingMethod: shippingMethod || '',
      items: mappedItems,
      subtotal: finalSubtotal,
      shippingFee: finalShippingFee,
      discount: finalDiscount,
      totalAmount: calculatedTotal,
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

    return NextResponse.json(serializeOrder(order.toJSON()), { status: 201 });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to create order' },
      { status: 500 }
    );
  }
}
