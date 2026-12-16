import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors } from '../_lib/cors.js';

interface CreateOrderBody {
  amountInINR?: number;
  receipt?: string;
  notes?: Record<string, string>;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return res.status(503).json({
      configured: false,
      error:
        'Razorpay test credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server.',
    });
  }

  try {
    const body = (req.body || {}) as CreateOrderBody;
    const amountInINR = Number(body.amountInINR);

    if (!Number.isFinite(amountInINR) || amountInINR <= 0) {
      return res.status(400).json({ error: 'amountInINR must be a positive number' });
    }

    const amountInPaise = Math.round(amountInINR * 100);
    const receipt = (body.receipt || `cf_${Date.now()}`).slice(0, 40);
    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt,
        notes: body.notes || {},
      }),
    });

    const data = (await rzpResponse.json()) as Record<string, unknown>;
    if (!rzpResponse.ok) {
      return res.status(rzpResponse.status).json({
        configured: true,
        error: (data.error as { description?: string } | undefined)?.description || 'Razorpay order creation failed',
      });
    }

    return res.status(200).json({
      configured: true,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      receipt: data.receipt,
      keyId,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Unexpected error creating Razorpay order',
    });
  }
}
