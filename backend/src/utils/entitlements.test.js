// Run: npm test (node --test). No DB needed.
// Pro vs free gating, under both values of the CROSS_PROFESSION_FREE switch.
const test = require('node:test');
const assert = require('node:assert');
const monetization = require('../config/monetization');

// entitlements reads the switch at require time — reload it per setting.
function load(crossFree) {
  monetization.CROSS_PROFESSION_FREE = crossFree;
  delete require.cache[require.resolve('./entitlements')];
  return require('./entitlements');
}

const DAY = 864e5;
const pro = () => ({ profession: 'Doctor', tier: 'pro', proExpiresAt: new Date(Date.now() + DAY) });
const expired = () => ({ profession: 'Doctor', tier: 'pro', proExpiresAt: new Date(Date.now() - DAY) });
const free = () => ({ profession: 'Doctor', tier: 'free', proExpiresAt: null });

test('isProActive: only an unexpired pro tier counts', () => {
  const { isProActive } = load(true);
  assert.ok(isProActive(pro()));
  assert.ok(!isProActive(expired()));
  assert.ok(!isProActive(free()));
  assert.ok(!isProActive({ tier: 'free', proExpiresAt: new Date(Date.now() + DAY) })); // stale date, free tier
});

test('cold-start free mode: everyone explores + chats across professions', () => {
  const e = load(true);
  for (const u of [free(), pro()]) {
    assert.strictEqual(e.getWeeklyUnlockState(u).unlimited, true);
    assert.ok(e.canChatCrossProfession(u));
    assert.ok(e.canAccessProfession(u, 'Lawyer').allowed);
  }
});

test('paywall mode: free user is capped, Pro is unlimited', () => {
  const e = load(false);
  const f = free();
  assert.strictEqual(e.getWeeklyUnlockState(f).unlimited, false);
  assert.ok(!e.canChatCrossProfession(f));
  assert.ok(!e.canChatCrossProfession(expired()));

  // First other profession uses the weekly slot; a second one is blocked.
  assert.strictEqual(e.canAccessProfession(f, 'Lawyer').willConsumeSlot, true);
  f.professionUnlocks = { weekStart: e.getWeekStart(), professions: ['Lawyer'] };
  assert.ok(e.canAccessProfession(f, 'Lawyer').allowed);
  assert.strictEqual(e.canAccessProfession(f, 'Pilot').allowed, false);
  assert.ok(e.canAccessProfession(f, 'Doctor').allowed); // own profession always open

  const p = pro();
  assert.strictEqual(e.getWeeklyUnlockState(p).unlimited, true);
  assert.ok(e.canChatCrossProfession(p));
  assert.ok(e.canAccessProfession(p, 'Pilot').allowed);
});

test('weekly allowances: Pro gets the Pro limit, free the free limit', () => {
  const e = load(true);
  assert.strictEqual(e.getWeeklyCounterState(pro(), 'superLikes', 1, 5).limit, 5);
  assert.strictEqual(e.getWeeklyCounterState(free(), 'superLikes', 1, 5).limit, 1);
});
