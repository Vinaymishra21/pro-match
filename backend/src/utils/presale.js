// Pre-launch Founding pass: phone-keyed pre-orders that turn into Pro on login.
const { PreOrder, User } = require('../models');
const { grantPro } = require('./grants');

// Indian mobile → the exact form the app sends at OTP login ("+91" + 10 digits),
// so a pre-order matches User.phone with a plain equality lookup.
// Accepts "98765 43210", "+91 98765-43210", "919876543210", "09876543210".
// Returns null for anything that isn't a valid Indian mobile.
function toIndianMobile(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

// Grants Pro for every paid, unclaimed pre-order on this user's phone. Called on
// OTP login and right after payment (if the account already exists). Each
// pre-order is claimed atomically, so concurrent logins can't double-grant.
// Returns the total Pro days granted (0 if nothing to claim).
async function claimPresale(user) {
  if (!user?.phone) return 0;
  let days = 0;
  for (;;) {
    const order = await PreOrder.findOneAndUpdate(
      { phone: user.phone, status: 'paid' },
      { status: 'claimed', claimedAt: new Date(), claimedBy: user._id },
      { new: true }
    );
    if (!order) break;
    // Claim-first, then grant: a crash in between under-grants (visible as a
    // 'claimed' row, fixable by hand) rather than double-granting.
    await grantPro(user, order.proDays);
    days += order.proDays;
  }
  return days;
}

// Marks a pre-order paid (idempotent — verify and webhook both call this) and,
// if an account with that phone already exists, activates Pro right away.
async function markPresalePaid({ orderId, paymentId }) {
  const order = await PreOrder.findOneAndUpdate(
    { orderId, status: 'created' },
    { status: 'paid', paymentId: paymentId || '', paidAt: new Date() },
    { new: true }
  );
  const current = order || (await PreOrder.findOne({ orderId }));
  if (!current) return null;
  if (current.status === 'paid') {
    const user = await User.findOne({ phone: current.phone });
    if (user) await claimPresale(user);
  }
  return current;
}

// Refund issued from the Razorpay dashboard (webhook refund.processed). A
// refunded pass can no longer be claimed; if it already was, admin revokes Pro.
async function markPresaleRefunded(paymentId) {
  if (!paymentId) return null;
  return PreOrder.findOneAndUpdate(
    { paymentId, status: { $in: ['created', 'paid'] } },
    { status: 'refunded' },
    { new: true }
  );
}

async function seatsTaken() {
  return PreOrder.countDocuments({ status: { $in: ['paid', 'claimed'] } });
}

module.exports = { toIndianMobile, claimPresale, markPresalePaid, markPresaleRefunded, seatsTaken };
