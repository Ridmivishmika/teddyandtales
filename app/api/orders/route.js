import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromRequest } from '@/lib/auth';
import { serializeOrder } from '@/lib/orderUtils';
import { sendOwnerNewOrderEmail } from '@/lib/email';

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

    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(orders.map(serializeOrder));
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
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
      productId: i.productId || i.id || null,
      title: i.title || i.name || i.productName || 'Stationery Item',
      price: parseFloat(i.price !== undefined ? i.price : (i.unitPrice || 0)),
      quantity: parseInt(i.quantity || 1, 10),
      imageUrl: i.imageUrl || i.image || i.productImageUrl || '',
      variant: i.variant || '',
    }));

    const computedSubtotal = mappedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const finalSubtotal = subtotal !== undefined ? parseFloat(subtotal) : computedSubtotal;
    const finalShippingFee =
      shippingFee !== undefined
        ? parseFloat(shippingFee)
        : shippingCost !== undefined
          ? parseFloat(shippingCost)
          : 0;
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

    const order = await prisma.order.create({
      data: {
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
      },
    });

    for (const item of mappedItems) {
      if (item.productId) {
        await prisma.product
          .update({
            where: { id: item.productId },
            data: { stockQuantity: { decrement: Math.abs(item.quantity) } },
          })
          .catch(() => {});
      }
    }

    await sendOwnerNewOrderEmail(order);

    return NextResponse.json(serializeOrder(order), { status: 201 });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json(
      { message: error.message || 'Failed to create order' },
      { status: 500 }
    );
  }
}
