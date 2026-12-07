// Run: npm test (node --test). No DB needed.
process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { toIndianMobile } = require('./presale');
const { verifyWebhookSignature } = require('./payments');

test('phone canonicalizes to the exact form the app logs in with', () => {
  for (const raw of ['9876543210', '98765 43210', '+91 98765-43210', '919876543210', '09876543210']) {
    assert.strictEqual(toIndianMobile(raw), '+919876543210', raw);
  }
});

test('rejects non-mobile / foreign numbers', () => {
  for (const raw of ['', '12345', '5876543210', '+1 415 555 0100', '98765432101']) {
    assert.strictEqual(toIndianMobile(raw), null, raw);
  }
});

test('webhook signature: raw bytes verify, parsed objects and tampering do not', () => {
  const raw = Buffer.from('{"event":"payment.captured"}');
  const sig = crypto.createHmac('sha256', 'whsec_test').update(raw).digest('hex');
  assert.strictEqual(verifyWebhookSignature(raw, sig), true);
  assert.strictEqual(verifyWebhookSignature(JSON.parse(raw), sig), false); // the old bug
  assert.strictEqual(verifyWebhookSignature(Buffer.from('{"event":"x"}'), sig), false);
  assert.strictEqual(verifyWebhookSignature(raw, undefined), false);
});
