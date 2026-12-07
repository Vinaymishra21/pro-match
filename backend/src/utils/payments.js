// Payment gateway abstraction (Razorpay). Stays in DEV/stub mode until you set
// RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET. In stub mode no real money moves —
// orders are faked and verification always succeeds so the entire entitlement
// flow is testable without keys. Talks to the Razorpay REST API with Node's
// built-in fetch (no SDK dependency).
const crypto = require('crypto');

const KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';

const LIVE = Boolean(KEY_ID && KEY_SECRET);

async function razorpay(path, body) {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Razorpay ${path} failed: ${data?.error?.description || res.status}`);
  return data;
}

const safeEqual = (a, b) =>
  typeof a === 'string' && typeof b === 'string' && a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// amountInr -> order. In stub mode returns a deterministic fake order.
async function createOrder(amountInr, receipt, notes = {}) {
  if (!LIVE) {
    return {
      id: `order_stub_${receipt}`,
      amount: amountInr * 100,
      currency: 'INR',
      receipt,
      notes,
      stub: true
    };
  }
  const order = await razorpay('/orders', {
    amount: amountInr * 100, // paise
    currency: 'INR',
    receipt: String(receipt).slice(0, 40), // Razorpay caps receipt at 40 chars
    notes
  });
  return { ...order, stub: false };
}

// Verifies the client-side checkout signature (order_id|payment_id).
function verifyPaymentSignature({ orderId, paymentId, signature }) {
  if (!LIVE) return true; // stub mode: accept
  const expected = crypto
    .createHmac('sha256', KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeEqual(expected, signature);
}

// Verifies a Razorpay webhook payload signature. rawBody must be the exact
// bytes Razorpay sent (server.js mounts a raw parser on the webhook paths).
function verifyWebhookSignature(rawBody, signature) {
  if (!WEBHOOK_SECRET || !Buffer.isBuffer(rawBody)) return false;
  const expected = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');
  return safeEqual(expected, signature);
}

module.exports = {
  LIVE,
  KEY_ID,
  createOrder,
  verifyPaymentSignature,
  verifyWebhookSignature
};
