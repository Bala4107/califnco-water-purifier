import type { VercelRequest, VercelResponse } from '@vercel/node';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  const key = escapeHtml(String(req.query.key || ''));
  const orderId = escapeHtml(String(req.query.orderId || ''));
  const amount = escapeHtml(String(req.query.amount || '0'));
  const name = escapeHtml(String(req.query.name || 'Califnco Customer'));
  const email = escapeHtml(String(req.query.email || ''));
  const phone = escapeHtml(String(req.query.phone || ''));
  const description = escapeHtml(String(req.query.description || 'Califnco Water Purifier Order'));

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Califnco Secure Razorpay Checkout</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    body {
      margin: 0;
      font-family: system-ui, -apple-system, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      display: flex;
      min-height: 100vh;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .card {
      background: #fff;
      border-radius: 16px;
      padding: 24px;
      max-width: 380px;
      width: 100%;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
      text-align: center;
    }
    .badge {
      display: inline-block;
      background: #dbeafe;
      color: #1d4ed8;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .btn {
      margin-top: 16px;
      background: #0b5ed7;
      color: #fff;
      border: 0;
      padding: 12px 20px;
      border-radius: 10px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      width: 100%;
    }
    .muted { color: #64748b; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">RAZORPAY TEST CHECKOUT</div>
    <h2 style="margin:0 0 8px">Califnco Secure Pay</h2>
    <p class="muted" id="status">Initializing Razorpay Test payment gateway...</p>
    <button class="btn" id="retryBtn" onclick="launchCheckout()">Open Razorpay Payment</button>
  </div>
  <script>
    function postToApp(data) {
      const msg = JSON.stringify(data);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(msg, '*');
      }
    }

    function launchCheckout() {
      if (!"${key}" || !"${orderId}") {
        document.getElementById('status').textContent = 'Missing Razorpay key or order ID.';
        postToApp({ event: 'failed', error: 'Missing key or orderId' });
        return;
      }

      const options = {
        key: "${key}",
        amount: "${amount}",
        currency: "INR",
        name: "Califnco Water Purifiers",
        description: "${description}",
        order_id: "${orderId}",
        prefill: {
          name: "${name}",
          email: "${email}",
          contact: "${phone}"
        },
        theme: { color: "#0B5ED7" },
        handler: function (response) {
          document.getElementById('status').textContent = 'Payment captured! Verifying signature...';
          postToApp({ event: 'success', payload: response });
        },
        modal: {
          ondismiss: function () {
            document.getElementById('status').textContent = 'Payment cancelled by user.';
            postToApp({ event: 'dismissed' });
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        const desc = (resp && resp.error && resp.error.description) || 'Payment failed';
        document.getElementById('status').textContent = desc;
        postToApp({ event: 'failed', error: desc, details: resp && resp.error });
      });
      rzp.open();
    }

    window.addEventListener('load', function () {
      setTimeout(launchCheckout, 250);
    });
  </script>
</body>
</html>`);
}
