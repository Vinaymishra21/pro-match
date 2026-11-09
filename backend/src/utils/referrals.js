// Cold-start growth: referral invites + the new-user "welcome boost".
// Both reuse existing infra — credits (grants.js) and the Discover boost-float
// (boostExpiresAt). Rewards fire at profile COMPLETION, not raw signup, which
// makes the welcome boost land when the user is actually discoverable and blocks
// referral-farming with empty throwaway accounts.
const { User } = require('../models');
const { WELCOME_BOOST_DAYS, REFERRAL_REWARD_CREDITS } = require('../config/monetization');

const DAY_MS = 24 * 60 * 60 * 1000;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous 0/O/1/I

function randomCode(len = 6) {
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

// A profile is "discoverable" by the same gate Discover uses: has a photo + age.
function isDiscoverable(user) {
  return Array.isArray(user.photos) && user.photos.length > 0 && user.age != null;
}

// Assign a unique referral code if the user has none. Retries on the (rare)
// unique-index collision. Mutates + saves the user only when it had to generate.
async function ensureReferralCode(user) {
  if (user.referralCode) return user.referralCode;
  // ponytail: collision retry loop, fine at this scale (32^6 ≈ 1e9 codes).
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = randomCode();
    try {
      user.referralCode = code;
      await user.save();
      return code;
    } catch (err) {
      if (err.code === 11000) continue; // taken — try another
      throw err;
    }
  }
  throw new Error('Could not generate a unique referral code');
}

// Link a brand-new user to their inviter (call at signup with a submitted code).
// Sets referredBy only; the payout happens later at profile completion. Safe to
// call with a missing/empty/invalid code (it just no-ops). Mutates user; the
// caller is responsible for saving (signup paths save/create right after).
async function linkReferral(newUser, rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code || newUser.referredBy) return false;
  const referrer = await User.findOne({ referralCode: code }).select('_id');
  if (!referrer || String(referrer._id) === String(newUser._id)) return false; // unknown or self
  newUser.referredBy = referrer._id;
  return true;
}

// Fire the one-time welcome boost + referral payout when a profile first becomes
// discoverable. Mutates `user` (the caller saves it); the referrer is saved here.
// Idempotent via the welcomeBoostGranted / referralRewarded flags.
async function onProfileComplete(user) {
  if (!isDiscoverable(user)) return;

  if (!user.welcomeBoostGranted) {
    user.boostExpiresAt = new Date(Date.now() + WELCOME_BOOST_DAYS * DAY_MS);
    user.welcomeBoostGranted = true;
  }

  if (user.referredBy && !user.referralRewarded) {
    const referrer = await User.findById(user.referredBy);
    if (referrer && String(referrer._id) !== String(user._id)) {
      referrer.credits = (referrer.credits || 0) + REFERRAL_REWARD_CREDITS;
      await referrer.save();
      user.credits = (user.credits || 0) + REFERRAL_REWARD_CREDITS;
    }
    // Mark rewarded even if the referrer vanished, so we never retry forever.
    user.referralRewarded = true;
  }
}

module.exports = { ensureReferralCode, linkReferral, onProfileComplete, isDiscoverable };
