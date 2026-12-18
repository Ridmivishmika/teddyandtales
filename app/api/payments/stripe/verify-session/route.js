import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import prisma from '@/lib/prisma';
import { sendOwnerNewOrderEmail, sendBuyerOrderStatusEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey, { apiVersion: '2023-10-16' }) : null;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const orderId = searchParams.get('orderId');

    if (sessionId && sessionId.startsWith('mock_session_')) {
      if (orderId) {
        const updatedOrder = await prisma.order.update({
          where: { id: orderId },
          data: { paymentStatus: 'Paid', orderStatus: 'Confirmed' },
        });
        await Promise.all([
          sendOwnerNewOrderEmail(updatedOrder),
          sendBuyerOrderStatusEmail(updatedOrder),
        ]);
      }
      return NextResponse.json({ success: true, message: 'Mock payment verified successfully' });
    }

    if (!stripe || !sessionId) {
      return NextResponse.json({ success: false, message: 'Stripe session or key not available' }, { status: 400 });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === 'paid') {
      const targetOrderId = orderId || session.client_reference_id || session.metadata?.orderId;
      if (targetOrderId) {
        const updatedOrder = await prisma.order.update({
          where: { id: targetOrderId },
          data: {
            paymentStatus: 'Paid',
            orderStatus: 'Confirmed',
            stripeSessionId: sessionId,
          },
        });
        await Promise.all([
          sendOwnerNewOrderEmail(updatedOrder),
          sendBuyerOrderStatusEmail(updatedOrder),
        ]);
      }
      return NextResponse.json({ success: true, status: 'paid' });
    }

    return NextResponse.json({ success: false, status: session.payment_status });
  } catch (error) {
    console.error('Verify Stripe session error:', error);
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
