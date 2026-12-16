import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FieldValue } from 'firebase-admin/firestore';
import { applyCors } from '../_lib/cors.js';
import { getFirebaseAdmin } from '../_lib/firebaseAdmin.js';

interface VerifyPaymentBody {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  firestoreOrderId?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return res.status(503).json({
      configured: false,
      verified: false,
      error: 'RAZORPAY_KEY_SECRET is not configured on the server.',
    });
  }

  const body = (req.body || {}) as VerifyPaymentBody;
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, firestoreOrderId } = body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({
      verified: false,
      error: 'Missing razorpay_order_id, razorpay_payment_id, or razorpay_signature.',
    });
  }

  const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedHex = crypto.createHmac('sha256', keySecret).update(payload).digest('hex');

  const actualBuf = Buffer.from(razorpay_signature, 'utf8');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');

  const isValid =
    actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);

  if (!isValid) {
    return res.status(400).json({
      verified: false,
      error: 'Razorpay payment signature verification failed.',
    });
  }

  let serverUpdatedFirestore = false;
  if (firestoreOrderId) {
    const admin = getFirebaseAdmin();
    if (admin) {
      try {
        const orderRef = admin.db.collection('orders').doc(firestoreOrderId);
        const snap = await orderRef.get();
        if (snap.exists) {
          await orderRef.update({
            paymentStatus: 'paid',
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
            razorpayVerified: true,
            updatedAt: new Date().toISOString(),
            statusHistory: FieldValue.arrayUnion({
              status: snap.data()?.orderStatus || 'placed',
              timestamp: new Date().toISOString(),
              note: `Payment verified via Razorpay (${razorpay_payment_id})`,
              updatedBy: 'razorpay-server-verify',
            }),
          });
          serverUpdatedFirestore = true;
        }
      } catch (err) {
        console.error('Admin Firestore update failed:', err instanceof Error ? err.message : String(err));
      }
    }
  }

  return res.status(200).json({
    verified: true,
    razorpay_order_id,
    razorpay_payment_id,
    serverUpdatedFirestore,
  });
}
