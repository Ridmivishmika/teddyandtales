import { formatShippingAddress } from './orderUtils';

const RESEND_API_URL = 'https://api.resend.com/emails';

/**
 * Send an email using the Resend REST API.
 * Never throws so email delivery issues do not break order processing.
 */
async function sendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || 'TeddyandTales <onboarding@resend.dev>';

  if (!apiKey || !to) {
    console.warn('Resend skipped: missing RESEND_API_KEY or recipient email.');
    return { skipped: true };
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      console.error('Resend API error:', data);
      return { ok: false, error: data };
    }
    return { ok: true, id: data.id };
  } catch (err) {
    console.error('Resend request failed:', err);
    return { ok: false, error: err.message };
  }
}

/**
 * Notify the store owner when a buyer places an order.
 */
export async function sendOwnerNewOrderEmail(order) {
  const ownerEmail = process.env.ADMIN_EMAIL || 'admin@teddyandtales.com';
  const items = Array.isArray(order.items) ? order.items : [];
  const addressText = formatShippingAddress(order.shippingAddress);

  const itemsRows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${item.title || item.name || 'Item'}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center;">${item.quantity}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;">$${Number(item.price || 0).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e293b;">
      <h2 style="color:#ff6584;margin-bottom:8px;">🧸 New Order Received — #${order.orderNumber}</h2>
      <p style="margin-top:0;color:#475569;">A customer just placed an order on <strong>Teddy and Tales And Treasure Hunt</strong>.</p>
      <div style="background:#f8fafc;padding:14px 16px;border-radius:10px;margin:16px 0;">
        <p style="margin:4px 0;"><strong>Customer:</strong> ${order.customerName} (${order.customerEmail})</p>
        <p style="margin:4px 0;"><strong>Phone:</strong> ${order.customerPhone || 'N/A'}</p>
        <p style="margin:4px 0;"><strong>Shipping Address:</strong> ${addressText || 'N/A'}</p>
        <p style="margin:4px 0;"><strong>Shipping Method:</strong> ${order.shippingMethod || 'Standard'}</p>
        <p style="margin:4px 0;"><strong>Payment Status:</strong> ${order.paymentStatus}</p>
        <p style="margin:4px 0;"><strong>Order Status:</strong> ${order.orderStatus}</p>
      </div>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:8px 10px;text-align:left;">Item</th>
            <th style="padding:8px 10px;text-align:center;">Qty</th>
            <th style="padding:8px 10px;text-align:right;">Price</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <p style="font-size:16px;font-weight:bold;text-align:right;color:#ff6584;">
        Total: $${Number(order.totalAmount || 0).toFixed(2)}
      </p>
    </div>
  `;

  return sendEmail({
    to: ownerEmail,
    subject: `🧸 New Order #${order.orderNumber} ($${Number(order.totalAmount || 0).toFixed(2)})`,
    html,
  });
}

/**
 * Notify the buyer when their order status or tracking details are updated.
 */
export async function sendBuyerOrderStatusEmail(order) {
  if (!order?.customerEmail) return { skipped: true };

  const statusEmoji =
    order.orderStatus === 'Delivered'
      ? '✅'
      : order.orderStatus === 'Shipped'
        ? '🚚'
        : order.orderStatus === 'Processing'
          ? '📦'
          : order.orderStatus === 'Cancelled'
            ? '❌'
            : '🧸';

  const trackingBlock = order.trackingNumber
    ? `
      <div style="background:#eff6ff;border:1px solid #bfdbfe;padding:12px 16px;border-radius:10px;margin:16px 0;">
        <p style="margin:4px 0;"><strong>Carrier:</strong> ${order.shippingCarrier || 'USPS'}</p>
        <p style="margin:4px 0;"><strong>Tracking Number:</strong> <code>${order.trackingNumber}</code></p>
        ${
          order.trackingUrl
            ? `<p style="margin:8px 0 0;"><a href="${order.trackingUrl}" style="color:#2563eb;font-weight:bold;">Track Your Package →</a></p>`
            : ''
        }
      </div>`
    : '';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e293b;">
      <h2 style="color:#ff6584;">${statusEmoji} Order Update — #${order.orderNumber}</h2>
      <p>Hi ${order.customerName || 'Valued Customer'},</p>
      <p>Your order <strong>#${order.orderNumber}</strong> status has been updated to:</p>
      <div style="display:inline-block;background:#ffeef2;color:#ff4770;padding:8px 16px;border-radius:999px;font-weight:bold;margin:8px 0;">
        ${order.orderStatus}
      </div>
      ${trackingBlock}
      <p style="color:#64748b;font-size:13px;margin-top:20px;">
        Thank you for shopping with Teddy and Tales And Treasure Hunt!
      </p>
    </div>
  `;

  return sendEmail({
    to: order.customerEmail,
    subject: `${statusEmoji} Order #${order.orderNumber} is now ${order.orderStatus}`,
    html,
  });
}
