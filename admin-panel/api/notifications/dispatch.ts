import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';
import { applyCors } from '../_lib/cors.js';
import { getFirebaseAdmin } from '../_lib/firebaseAdmin.js';

interface DispatchBody {
  userId?: string;
  toEmail?: string;
  toPhone?: string;
  toName?: string;
  pushTokens?: string[];
  title?: string;
  message?: string;
  type?: 'order' | 'dealer' | 'service' | 'system';
  referenceId?: string;
}

async function sendEmail(toEmail: string, toName: string, title: string, message: string): Promise<string> {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY;
  const privateKey = process.env.EMAILJS_PRIVATE_KEY;

  if (serviceId && templateId && publicKey) {
    try {
      const resp = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: serviceId,
          template_id: templateId,
          user_id: publicKey,
          accessToken: privateKey || undefined,
          template_params: {
            to_email: toEmail,
            to_name: toName,
            subject: title,
            message,
            brand_name: 'Califnco Water Purifiers',
          },
        }),
      });
      if (resp.ok) return 'sent_emailjs';
      const errText = await resp.text();
      return `failed_emailjs: ${resp.status} ${errText.slice(0, 120)}`;
    } catch (err) {
      return `failed_emailjs: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: `"Califnco Water Purifiers" <${smtpUser}>`,
        to: toEmail,
        subject: title,
        text: message,
        html: `<div style="font-family:sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#0b5ed7;margin-top:0">${title}</h2>
          <p style="color:#334155;line-height:1.6">${message}</p>
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0"/>
          <p style="color:#64748b;font-size:12px">Califnco Water Purifiers • Customer Care</p>
        </div>`,
      });
      return 'sent_smtp';
    } catch (err) {
      return `failed_smtp: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  return 'skipped_unconfigured';
}

async function sendSms(toPhone: string, message: string): Promise<string> {
  const apiKey = process.env.TEXTBEE_API_KEY;
  const deviceId = process.env.TEXTBEE_DEVICE_ID;
  if (!apiKey || !deviceId) {
    return 'skipped_unconfigured';
  }

  const normalized = toPhone.startsWith('+') ? toPhone : `+91${toPhone.replace(/\D/g, '')}`;
  try {
    const resp = await fetch(`https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        recipients: [normalized],
        message: `Califnco: ${message}`,
      }),
    });
    if (resp.ok) return 'sent_textbee';
    const text = await resp.text();
    return `failed_textbee: ${resp.status} ${text.slice(0, 120)}`;
  } catch (err) {
    return `failed_textbee: ${err instanceof Error ? err.message : String(err)}`;
  }
}

async function sendPush(
  tokens: string[],
  title: string,
  body: string,
  data: Record<string, string>
): Promise<string> {
  if (!tokens.length) return 'skipped_no_device_token';

  const expoTokens = tokens.filter((t) => t.startsWith('ExponentPushToken['));
  const fcmTokens = tokens.filter((t) => !t.startsWith('ExponentPushToken['));
  const results: string[] = [];

  if (expoTokens.length > 0) {
    try {
      const resp = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          expoTokens.map((to) => ({
            to,
            sound: 'default',
            title,
            body,
            data,
          }))
        ),
      });
      results.push(resp.ok ? 'sent_expo_push' : `failed_expo_push_${resp.status}`);
    } catch (err) {
      results.push(`failed_expo_push: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (fcmTokens.length > 0) {
    const admin = getFirebaseAdmin();
    if (!admin) {
      results.push('skipped_fcm_admin_unconfigured');
    } else {
      try {
        const res = await admin.messaging.sendEachForMulticast({
          tokens: fcmTokens,
          notification: { title, body },
          data,
        });
        results.push(`sent_fcm_${res.successCount}_of_${fcmTokens.length}`);
      } catch (err) {
        results.push(`failed_fcm: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  return results.join('; ') || 'skipped_no_valid_tokens';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = (req.body || {}) as DispatchBody;
  const title = body.title || 'Califnco Notification';
  const message = body.message || '';
  if (!message) {
    return res.status(400).json({ error: 'message is required' });
  }

  let resolvedTokens = Array.isArray(body.pushTokens) ? [...body.pushTokens] : [];
  const admin = getFirebaseAdmin();
  if (admin && body.userId && resolvedTokens.length === 0) {
    try {
      const userSnap = await admin.db.collection('users').doc(body.userId).get();
      const userTokens = userSnap.data()?.pushTokens;
      if (Array.isArray(userTokens)) {
        resolvedTokens = userTokens.filter((t): t is string => typeof t === 'string');
      }
    } catch {
      // Non-fatal fallback
    }
  }

  const [emailStatus, smsStatus, pushStatus] = await Promise.all([
    body.toEmail ? sendEmail(body.toEmail, body.toName || 'Customer', title, message) : Promise.resolve('skipped_no_email'),
    body.toPhone ? sendSms(body.toPhone, message) : Promise.resolve('skipped_no_phone'),
    sendPush(resolvedTokens, title, message, {
      type: body.type || 'system',
      referenceId: body.referenceId || '',
    }),
  ]);

  return res.status(200).json({
    ok: true,
    channelStatus: {
      push: pushStatus,
      email: emailStatus,
      sms: smsStatus,
    },
  });
}
