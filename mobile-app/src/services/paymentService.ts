import { getApiBaseUrl } from '@/config/env';

export interface RazorpayOrderResult {
  configured: boolean;
  orderId?: string;
  amount?: number;
  currency?: string;
  keyId?: string;
  error?: string;
}

export interface RazorpayVerifyResult {
  verified: boolean;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  serverUpdatedFirestore?: boolean;
  error?: string;
}

export async function getPaymentGatewayStatus(): Promise<{
  reachable: boolean;
  razorpayTestMode: boolean;
  razorpayKeyId: string | null;
}> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return { reachable: false, razorpayTestMode: false, razorpayKeyId: null };
  }

  try {
    const resp = await fetch(`${baseUrl}/api/health`);
    if (!resp.ok) return { reachable: false, razorpayTestMode: false, razorpayKeyId: null };
    const data = (await resp.json()) as {
      integrations?: { razorpayTestMode?: boolean; razorpayKeyId?: string | null };
    };
    return {
      reachable: true,
      razorpayTestMode: Boolean(data.integrations?.razorpayTestMode),
      razorpayKeyId: data.integrations?.razorpayKeyId || null,
    };
  } catch {
    return { reachable: false, razorpayTestMode: false, razorpayKeyId: null };
  }
}

export async function createRazorpayOrder(
  amountInINR: number,
  receipt: string,
  notes?: Record<string, string>
): Promise<RazorpayOrderResult> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return {
      configured: false,
      error: 'EXPO_PUBLIC_API_BASE_URL is not configured yet.',
    };
  }

  const resp = await fetch(`${baseUrl}/api/razorpay/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amountInINR, receipt, notes }),
  });

  const data = (await resp.json()) as RazorpayOrderResult;
  if (!resp.ok) {
    return {
      configured: data.configured ?? false,
      error: data.error || 'Could not initialize Razorpay order.',
    };
  }

  return data;
}

export async function verifyRazorpayPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  firestoreOrderId?: string;
}): Promise<RazorpayVerifyResult> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return { verified: false, error: 'Backend API URL is missing.' };
  }

  const resp = await fetch(`${baseUrl}/api/razorpay/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await resp.json()) as RazorpayVerifyResult;
  if (!resp.ok) {
    return { verified: false, error: data.error || 'Signature verification failed.' };
  }
  return data;
}

export function buildRazorpayCheckoutUrl(params: {
  keyId: string;
  orderId: string;
  amount: number;
  name: string;
  email: string;
  phone: string;
  description: string;
}): string {
  const baseUrl = getApiBaseUrl();
  const qs = new URLSearchParams({
    key: params.keyId,
    orderId: params.orderId,
    amount: String(params.amount),
    name: params.name,
    email: params.email,
    phone: params.phone,
    description: params.description,
  });
  return `${baseUrl}/api/razorpay/checkout?${qs.toString()}`;
}
