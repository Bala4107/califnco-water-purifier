export interface IntegrationHealth {
  ok: boolean;
  integrations: {
    razorpayTestMode: boolean;
    razorpayKeyId: string | null;
    firebaseAdmin: boolean;
    email: 'emailjs' | 'smtp' | false;
    sms: 'textbee' | false;
    pushExpoApi: boolean;
    pushFcmServer: boolean;
  };
}

export async function fetchApiHealth(): Promise<IntegrationHealth | null> {
  try {
    const resp = await fetch('/api/health');
    if (!resp.ok) return null;
    return (await resp.json()) as IntegrationHealth;
  } catch {
    return null;
  }
}

export async function dispatchNotificationApi(payload: {
  userId?: string;
  toEmail?: string;
  toPhone?: string;
  toName?: string;
  title: string;
  message: string;
  type: 'order' | 'dealer' | 'service' | 'system';
  referenceId?: string;
}): Promise<{ push: string; email: string; sms: string }> {
  try {
    const resp = await fetch('/api/notifications/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      return { push: 'api_unavailable', email: 'api_unavailable', sms: 'api_unavailable' };
    }
    const data = (await resp.json()) as { channelStatus?: { push: string; email: string; sms: string } };
    return (
      data.channelStatus || {
        push: 'unknown',
        email: 'unknown',
        sms: 'unknown',
      }
    );
  } catch {
    return { push: 'network_error', email: 'network_error', sms: 'network_error' };
  }
}
