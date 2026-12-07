// Single source of truth for all pricing / limits. Change values here only.
module.exports = {
  // Pro subscription plans. `id` is what the client sends; both unlock full Pro.
  PRO_PLANS: [
    { id: 'weekly', label: 'Weekly', priceInr: 99, periodDays: 7 },
    { id: 'monthly', label: 'Monthly', priceInr: 299, periodDays: 30, popular: true }
  ],

  // Legacy single-plan constants (kept for any old references; = monthly).
  PRO_PRICE_INR: 299,
  PRO_PERIOD_DAYS: 30,

  // Cross-profession discovery (the USP funnel)
  // Cold-start switch: while true, browsing/liking ANY profession is free and
  // unlimited (empty-deck feeling kills a new app). Flip to false per the
  // swipe-limits logic once a city has density, and the weekly-unlock paywall
  // below comes back exactly as built. ponytail: single toggle, reversible.
  CROSS_PROFESSION_FREE: true,
  FREE_WEEKLY_PROFESSION_UNLOCKS: 1, // free users may open 1 other-profession deck per week (2 total incl. their own)

  // Credits wallet — 1 credit = ₹1. A spot-reveal costs 10 credits (≈ ₹10).
  CREDIT_VALUE_INR: 1,
  REVEAL_COST_CREDITS: 20,

  // Purchasable credit packs (priced for India; bonus credits scale with size)
  CREDIT_PACKS: [
    { id: 'pack_50', priceInr: 50, credits: 50 },
    { id: 'pack_100', priceInr: 100, credits: 110 },
    { id: 'pack_200', priceInr: 200, credits: 240 }
  ],

  // Super Like — send a standout like that surfaces first (and highlighted) in
  // the recipient's Likes list. Everyone gets a small free weekly allowance;
  // Pro gets more; beyond that they cost credits. Spend model reuses the wallet.
  SUPERLIKE_COST_CREDITS: 5,
  FREE_WEEKLY_SUPERLIKES: 1,
  PRO_WEEKLY_SUPERLIKES: 5,

  // Boost / Spotlight — float to the front of the deck for a fixed window. Free
  // users buy with credits; Pro gets one free boost each week.
  BOOST_COST_CREDITS: 30,
  BOOST_DURATION_MINUTES: 30,
  FREE_WEEKLY_BOOSTS: 0,
  PRO_WEEKLY_BOOSTS: 1,

  // --- Cold-start growth ---------------------------------------------------
  // Welcome boost: every new user is floated to the front of decks (reuses the
  // Boost float) for their first few days once their profile is discoverable,
  // so they get seen and matched early instead of landing in a dead deck.
  WELCOME_BOOST_DAYS: 3,

  // Referral: when an invited user completes their profile, BOTH sides get
  // credits. Rewarding at completion (not raw signup) blocks throwaway-account
  // farming. 50 credits ≈ ₹50 ≈ 2–3 spot-reveals.
  REFERRAL_REWARD_CREDITS: 50,

  // --- Pre-launch "Founding pass" (sold on the website) ----------------------
  // Pay now at a discount; the Pro period starts the first time that phone
  // number logs in to the app (not at payment — no burning Pro before launch).
  // Set active:false to close sales. Each pre-order stores its own proDays, so
  // changing these later never alters what someone already bought.
  PRESALE: {
    active: true,
    priceInr: 149,
    originalInr: 299, // = monthly Pro, shown struck through (50% off)
    proDays: 30,
    seats: 500 // scarcity cap; paid + claimed pre-orders count against it
  }
};
