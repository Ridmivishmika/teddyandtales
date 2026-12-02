import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import connectDB from '@/lib/mongodb';
import Order from '@/models/Order';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, { apiVersion: '2023-10-16' }) : null;

export async function POST(request) {
  try {
    const body = await request.json();
    const { orderId, successUrl, cancelUrl } = body;

    if (!orderId) {
      return NextResponse.json({ message: 'orderId is required' }, { status: 400 });
    }

    await connectDB();
    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 });
    }

    if (!stripe) {
      // In development or when Stripe is not configured yet, return a mock session URL for testing
      console.warn('Stripe secret key not configured. Providing sandbox session response.');
      const mockSessionId = `mock_session_${Date.now()}`;
      let mockUrl;
      if (successUrl) {
        mockUrl = successUrl.includes('{CHECKOUT_SESSION_ID}')
          ? successUrl.replace('{CHECKOUT_SESSION_ID}', mockSessionId)
          : `${successUrl}${successUrl.includes('?') ? '&' : '?'}session_id=${mockSessionId}&order_id=${order._id}`;
      } else {
        mockUrl = `/orders?session_id=${mockSessionId}&order_id=${order._id}`;
      }
      return NextResponse.json({
        sessionId: mockSessionId,
        url: mockUrl,
        sessionUrl: mockUrl,
      });
    }

    const host = request.headers.get('origin') || 'http://localhost:3000';

    const lineItems = order.items.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.title,
          images: item.imageUrl ? [item.imageUrl] : [],
        },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    }));

    if (order.shippingFee && order.shippingFee > 0) {
      lineItems.push({
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'Shipping Fee',
          },
          unit_amount: Math.round(order.shippingFee * 100),
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      customer_email: order.customerEmail,
      client_reference_id: order._id.toString(),
      success_url: successUrl || `${host}/orders?session_id={CHECKOUT_SESSION_ID}&order_id=${order._id}`,
      cancel_url: cancelUrl || `${host}/checkout?order_id=${order._id}`,
      metadata: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
      },
    });

    order.stripeSessionId = session.id;
    await order.save();

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
      sessionUrl: session.url,
    });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return NextResponse.json({ message: error.message || 'Payment initiation failed' }, { status: 500 });
  }
}
