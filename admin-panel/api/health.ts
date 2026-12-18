
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors } from './_lib/cors.js';
import { getFirebaseAdmin } from './_lib/firebaseAdmin.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;

  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );

  // Actually initialize Firebase Admin instead of checking only an env variable.
  const firebaseAdminConfigured = Boolean(getFirebaseAdmin());

  const emailjsConfigured = Boolean(
    process.env.EMAILJS_SERVICE_ID &&
      process.env.EMAILJS_TEMPLATE_ID &&
      process.env.EMAILJS_PUBLIC_KEY
  );

  const smtpConfigured = Boolean(
    process.env.SMTP_USER && process.env.SMTP_PASS
  );

  const textbeeConfigured = Boolean(
    process.env.TEXTBEE_API_KEY && process.env.TEXTBEE_DEVICE_ID
  );

  res.status(200).json({
    ok: true,
    service: 'califnco-serverless-api',
    timestamp: new Date().toISOString(),
    integrations: {
      razorpayTestMode: razorpayConfigured,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
      firebaseAdmin: firebaseAdminConfigured,
      email: emailjsConfigured ? 'emailjs' : smtpConfigured ? 'smtp' : false,
      sms: textbeeConfigured ? 'textbee' : false,
      pushExpoApi: true,
      pushFcmServer: firebaseAdminConfigured,
    },
  });
}
