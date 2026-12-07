const { User, ProcessedPayment, PromoCode, PromoRedemption } = require('../models');
const { sanitizeUser } = require('../utils/auth');
const { isProActive } = require('../utils/entitlements');
const { grantPro, grantCredits } = require('../utils/grants');
const payments = require('../utils/payments');
const { markPresalePaid, markPresaleRefunded } = require('../utils/presale');
const {
  PRO_PLANS,
  CREDIT_PACKS,
  CREDIT_VALUE_INR,
  SUPERLIKE_COST_CREDITS,
  FREE_WEEKLY_SUPERLIKES,
  PRO_WEEKLY_SUPERLIKES,
  BOOST_COST_CREDITS,
  BOOST_DURATION_MINUTES,
  FREE_WEEKLY_BOOSTS,
  PRO_WEEKLY_BOOSTS,
  REVEAL_COST_CREDITS
} = require('../config/monetization');

const BILLING_DEV_MODE = process.env.BILLING_DEV_MODE !== 'false' && !payments.LIVE;

function findPack(packId) {
  return CREDIT_PACKS.find((p) => p.id === packId) || null;
}

function findPlan(planId) {
  // Default to monthly when no plan specified (back-compat with old clients).
  if (!planId) return PRO_PLANS.find((p) => p.id === 'monthly') || PRO_PLANS[0];
  return PRO_PLANS.find((p) => p.id === planId) || null;
}

// Resolves what an order is for and how much it costs.
function resolvePurchase(type, packId, planId) {
  if (type === 'pro') {
    const plan = findPlan(planId);
    if (!plan) return null;
    return {
      amountInr: plan.priceInr,
      label: `Pro ${plan.label} (${plan.periodDays} days)`,
      notes: { type: 'pro', planId: plan.id }
    };
  }
  if (type === 'credits') {
    const pack = findPack(packId);
    if (!pack) return null;
    return {
      amountInr: pack.priceInr,
      label: `${pack.credits} credits`,
      notes: { type: 'credits', packId }
    };
  }
  return null;
}

// Pure discount math (money path — kept separate so it's unit-testable).
// Clamps the discount to [0, base] so a promo can never make the price negative.
function computeDiscount(kind, value, baseInr) {
  const raw = kind === 'percent' ? Math.round((baseInr * value) / 100) : Math.round(value);
  const discountInr = Math.max(0, Math.min(raw, baseInr));
  return { discountInr, finalInr: baseInr - discountInr };
}

// Validates a promo code against a purchase and computes the discount. Returns
// { ok, promo?, discountInr?, finalInr?, reason? }. Pure read — never mutates.
async function evaluatePromo(rawCode, type, baseInr) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { ok: false, reason: 'Enter a code' };

  const promo = await PromoCode.findOne({ code });
  if (!promo || !promo.active) return { ok: false, reason: 'Invalid or inactive code' };
  if (promo.expiresAt && promo.expiresAt < new Date()) return { ok: false, reason: 'This code has expired' };
  if (promo.maxRedemptions != null && promo.redeemedCount >= promo.maxRedemptions) {
    return { ok: false, reason: 'This code has been fully redeemed' };
  }
  if (promo.appliesTo !== 'all' && promo.appliesTo !== type) {
    return { ok: false, reason: `This code doesn't apply to ${type === 'pro' ? 'Pro' : 'credits'}` };
  }

  const { discountInr, finalInr } = computeDiscount(promo.kind, promo.value, baseInr);
  return { ok: true, promo, discountInr, finalInr };
}

// Records a redemption once a promo-discounted purchase completes: bumps the
// counter AND logs who used it (a PromoRedemption row) so admins can see the
// exact profiles behind each code. ctx = { userId, type, amountInr, discountInr }.
async function redeemPromo(rawCode, ctx = {}) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return;
  const promo = await PromoCode.findOneAndUpdate({ code }, { $inc: { redeemedCount: 1 } }, { new: true });
  if (promo && ctx.userId) {
    await PromoRedemption.create({
      promo: promo._id,
      code,
      user: ctx.userId,
      type: ctx.type || 'pro',
      amountInr: ctx.amountInr || 0,
      discountInr: ctx.discountInr || 0
    });
  }
}

// Reserves an idempotency key BEFORE granting. Returns true if this caller won
// the reservation (and should grant), false if the payment was already
// processed (grant must be skipped to avoid double-crediting). Record-first is
// deliberate: on the rare crash between reserve and grant we under-grant (safe,
// manually recoverable) rather than double-grant.
async function reservePayment(key, { userId, type, amountInr, source }) {
  if (!key) return true; // no id available (stub mode) — nothing to dedupe on
  try {
    await ProcessedPayment.create({ key: String(key), userId, type, amountInr, source });
    return true;
  } catch (err) {
    if (err.code === 11000) return false; // already processed
    throw err;
  }
}

// Applies the entitlement for a verified purchase.
async function applyPurchase(user, type, packId, planId) {
  if (type === 'pro') {
    const plan = findPlan(planId);
    await grantPro(user, plan.periodDays);
    return { granted: 'pro', planId: plan.id };
  }
  const pack = findPack(packId);
  await grantCredits(user, pack.credits);
  return { granted: 'credits', credits: pack.credits };
}

// GET /billing/catalog — prices the client renders on the paywall.
function getCatalog(req, res) {
  return res.json({
    proPlans: PRO_PLANS,
    creditPacks: CREDIT_PACKS,
    creditValueInr: CREDIT_VALUE_INR,
    // Exposed so the paywall never hardcodes (and drifts from) the real cost.
    revealCost: REVEAL_COST_CREDITS,
    superLike: {
      costCredits: SUPERLIKE_COST_CREDITS,
      freeWeekly: FREE_WEEKLY_SUPERLIKES,
      proWeekly: PRO_WEEKLY_SUPERLIKES
    },
    boost: {
      costCredits: BOOST_COST_CREDITS,
      durationMinutes: BOOST_DURATION_MINUTES,
      freeWeekly: FREE_WEEKLY_BOOSTS,
      proWeekly: PRO_WEEKLY_BOOSTS
    },
    devMode: BILLING_DEV_MODE,
    keyId: payments.KEY_ID || null
  });
}

// POST /billing/create-order { type:'pro'|'credits', packId?, planId? }
async function createOrder(req, res) {
  const { type, packId, planId, promoCode } = req.body;
  const purchase = resolvePurchase(type, packId, planId);
  if (!purchase) {
    return res.status(400).json({ message: 'Invalid purchase type, plan or pack' });
  }

  // Apply a promo code if it validates (silently ignored if it doesn't — the
  // paywall validates up front, this is the authoritative recompute).
  let amountInr = purchase.amountInr;
  let promo = null;
  if (promoCode) {
    const ev = await evaluatePromo(promoCode, type, purchase.amountInr);
    if (ev.ok) {
      amountInr = ev.finalInr;
      promo = { code: ev.promo.code, discountInr: ev.discountInr };
    }
  }

  const receipt = `${req.auth.id}_${type}_${packId || planId || 'pro'}`;
  const order = await payments.createOrder(amountInr, receipt, {
    ...purchase.notes,
    userId: String(req.auth.id),
    ...(promo ? { promoCode: promo.code } : {})
  });

  return res.json({
    order,
    keyId: payments.KEY_ID || null,
    devMode: BILLING_DEV_MODE,
    purchase: {
      type,
      packId: packId || null,
      planId: planId || null,
      amountInr,
      originalInr: purchase.amountInr,
      label: purchase.label,
      promo
    }
  });
}

// POST /billing/verify { type, packId?, orderId, paymentId, signature }
// Client calls this after Razorpay checkout. In dev/stub mode signature checks
// pass and the entitlement is granted immediately.
async function verifyPayment(req, res) {
  const { type, packId, planId, orderId, paymentId, signature, promoCode } = req.body;

  const purchase = resolvePurchase(type, packId, planId);
  if (!purchase) {
    return res.status(400).json({ message: 'Invalid purchase type, plan or pack' });
  }

  const ok = payments.verifyPaymentSignature({ orderId, paymentId, signature });
  if (!ok) {
    return res.status(400).json({ message: 'Payment verification failed', code: 'BAD_SIGNATURE' });
  }

  const user = await User.findById(req.auth.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  // Idempotency: dedupe on paymentId so a double /verify (or verify + webhook
  // for the same payment) grants only once.
  const idemKey = paymentId || orderId;
  const won = await reservePayment(idemKey, {
    userId: user.id,
    type,
    amountInr: purchase.amountInr,
    source: 'verify'
  });

  if (!won) {
    // Already granted by an earlier verify/webhook — return current state, no re-grant.
    return res.json({
      ok: true,
      duplicate: true,
      user: sanitizeUser(user),
      isPro: isProActive(user)
    });
  }

  const result = await applyPurchase(user, type, packId, planId);
  if (promoCode) {
    const ev = await evaluatePromo(promoCode, type, purchase.amountInr);
    await redeemPromo(promoCode, {
      userId: user.id,
      type,
      amountInr: ev.ok ? ev.finalInr : purchase.amountInr,
      discountInr: ev.ok ? ev.discountInr : 0
    });
  }
  return res.json({ ok: true, ...result, user: sanitizeUser(user), isPro: isProActive(user) });
}

// POST /billing/dev/grant { type:'pro'|'credits', packId? }
// Test-only shortcut to grant entitlements without any payment. Disabled when
// real Razorpay keys are configured.
async function devGrant(req, res) {
  if (!BILLING_DEV_MODE) {
    return res.status(403).json({ message: 'Dev grant disabled in live billing mode' });
  }

  const { type, packId, planId, promoCode } = req.body;
  const purchase = resolvePurchase(type, packId, planId);
  if (!purchase) {
    return res.status(400).json({ message: 'Invalid purchase type, plan or pack' });
  }

  const user = await User.findById(req.auth.id);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const result = await applyPurchase(user, type, packId, planId);
  if (promoCode) {
    const ev = await evaluatePromo(promoCode, type, purchase.amountInr);
    await redeemPromo(promoCode, {
      userId: user.id,
      type,
      amountInr: ev.ok ? ev.finalInr : purchase.amountInr,
      discountInr: ev.ok ? ev.discountInr : 0
    });
  }
  return res.json({ ok: true, dev: true, ...result, user: sanitizeUser(user), isPro: isProActive(user) });
}

// POST /billing/webhook — Razorpay server-to-server confirmation (the reliable
// grant path). Mounted with a raw body parser so the signature can be verified.
async function webhook(req, res) {
  const signature = req.headers['x-razorpay-signature'];
  const raw = req.body; // Buffer (raw parser)

  if (!payments.verifyWebhookSignature(raw, signature)) {
    return res.status(400).json({ message: 'Invalid webhook signature' });
  }

  let event;
  try {
    event = JSON.parse(raw.toString('utf-8'));
  } catch {
    return res.status(400).json({ message: 'Invalid payload' });
  }

  // Website Founding-pass payments (no app account yet) — keyed by order id.
  const paymentEntity = event.payload?.payment?.entity || {};
  if (event.event === 'payment.captured' && paymentEntity.notes?.type === 'presale') {
    await markPresalePaid({ orderId: paymentEntity.order_id, paymentId: paymentEntity.id });
    return res.json({ received: true });
  }
  if (event.event === 'refund.processed') {
    await markPresaleRefunded(event.payload?.refund?.entity?.payment_id);
    return res.json({ received: true });
  }

  // Grant on successful payment capture using the notes we attached at order time.
  if (event.event === 'payment.captured') {
    const entity = paymentEntity;
    const notes = entity.notes || {};
    const user = notes.userId ? await User.findById(notes.userId) : null;
    if (user && notes.type) {
      // Same idempotency key as /verify (the Razorpay payment id), so whichever
      // path arrives second is a no-op instead of a second grant.
      const won = await reservePayment(entity.id, {
        userId: user.id,
        type: notes.type,
        amountInr: entity.amount ? entity.amount / 100 : 0,
        source: 'webhook'
      });
      if (won) {
        await applyPurchase(user, notes.type, notes.packId, notes.planId);
        if (notes.promoCode) {
          await redeemPromo(notes.promoCode, {
            userId: user.id,
            type: notes.type,
            amountInr: entity.amount ? entity.amount / 100 : 0
          });
        }
      }
    }
  }

  return res.json({ received: true });
}

// POST /billing/promo/validate { code, type, planId?, packId? } — preview the
// discount for the paywall before checkout. 200 with valid:false for a bad code.
async function validatePromo(req, res) {
  const { code, type, planId, packId } = req.body;
  const purchase = resolvePurchase(type, packId, planId);
  if (!purchase) {
    return res.status(400).json({ message: 'Invalid purchase type, plan or pack' });
  }

  const ev = await evaluatePromo(code, type, purchase.amountInr);
  if (!ev.ok) {
    return res.json({ valid: false, message: ev.reason });
  }

  return res.json({
    valid: true,
    code: ev.promo.code,
    kind: ev.promo.kind,
    value: ev.promo.value,
    originalInr: purchase.amountInr,
    discountInr: ev.discountInr,
    finalInr: ev.finalInr
  });
}

module.exports = {
  getCatalog,
  createOrder,
  verifyPayment,
  devGrant,
  webhook,
  validatePromo,
  computeDiscount
};
