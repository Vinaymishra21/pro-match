// Public (no login) endpoints the website uses to sell the Founding pass.
const { PreOrder } = require('../models');
const payments = require('../utils/payments');
const { PRESALE } = require('../config/monetization');
const { toIndianMobile, markPresalePaid, seatsTaken } = require('../utils/presale');

// Never take "stub" payments in production: without Razorpay keys the stub
// verifier accepts anything, which would hand out free Pro.
const OPEN = () => PRESALE.active && (payments.LIVE || process.env.NODE_ENV !== 'production');

const clean = (v, max = 80) => String(v || '').trim().slice(0, max);
const maskPhone = (p) => `${p.slice(0, 3)} ••••• ${p.slice(-5)}`;

// GET /presale — price + live seat counter for the website.
async function getPresale(req, res) {
  const taken = await seatsTaken();
  return res.json({
    open: OPEN() && taken < PRESALE.seats,
    priceInr: PRESALE.priceInr,
    originalInr: PRESALE.originalInr,
    proDays: PRESALE.proDays,
    seats: PRESALE.seats,
    seatsLeft: Math.max(0, PRESALE.seats - taken),
    keyId: payments.KEY_ID || null,
    live: payments.LIVE
  });
}

// POST /presale/order { phone, name, email?, city, profession? }
async function createPresaleOrder(req, res) {
  if (!OPEN()) return res.status(503).json({ message: 'Founding passes are not on sale right now.' });

  const phone = toIndianMobile(req.body.phone);
  const name = clean(req.body.name);
  if (!phone) return res.status(400).json({ message: 'Enter a valid 10-digit Indian mobile number.' });
  if (!name) return res.status(400).json({ message: 'Please tell us your name.' });

  // ponytail: count-then-create can oversell by a few under a burst; fine for a 500-seat promo.
  if ((await seatsTaken()) >= PRESALE.seats) {
    return res.status(409).json({ message: 'All founding passes are taken.', code: 'SOLD_OUT' });
  }

  const order = await payments.createOrder(PRESALE.priceInr, `presale_${Date.now()}`, {
    type: 'presale',
    phone
  });

  await PreOrder.create({
    phone,
    name,
    email: clean(req.body.email, 120),
    city: clean(req.body.city),
    profession: clean(req.body.profession),
    orderId: order.id,
    amountInr: PRESALE.priceInr,
    proDays: PRESALE.proDays
  });

  return res.json({
    orderId: order.id,
    amount: order.amount, // paise, for Razorpay Checkout
    currency: order.currency,
    keyId: payments.KEY_ID || null,
    stub: Boolean(order.stub),
    prefill: { name, contact: phone, email: clean(req.body.email, 120) }
  });
}

// POST /presale/verify { orderId, paymentId, signature } — called by the website
// after Razorpay Checkout succeeds. The webhook is the backup path.
async function verifyPresale(req, res) {
  const { orderId, paymentId, signature } = req.body;
  if (!orderId) return res.status(400).json({ message: 'orderId is required' });

  if (!payments.verifyPaymentSignature({ orderId, paymentId, signature })) {
    return res.status(400).json({ message: 'Payment verification failed', code: 'BAD_SIGNATURE' });
  }

  const order = await markPresalePaid({ orderId, paymentId });
  if (!order) return res.status(404).json({ message: 'Order not found' });

  return res.json({
    ok: true,
    status: order.status,
    phone: maskPhone(order.phone),
    proDays: order.proDays
  });
}

module.exports = { getPresale, createPresaleOrder, verifyPresale };
