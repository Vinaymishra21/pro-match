// Canonical profession "worlds" — the matchable buckets. Discovery and PRISM
// theming key on the world stored in user.profession; the specific title (e.g.
// "Powerlifter") lives in user.jobTitle. The client resolves a picked/typed role
// to a world; the backend validates it and coerces anything unknown to 'Other'.
//
// Keep this key list in sync with src/constants/professions.ts.
// ponytail: two copies of the world list (RN + Node are separate packages);
// if it drifts, unify via a generated JSON.
const WORLDS = [
  { key: 'Software Engineer', verify: 'work' },
  { key: 'Doctor', verify: 'work' },
  { key: 'Teacher', verify: 'work' },
  { key: 'Lawyer', verify: 'work' },
  { key: 'Designer', verify: 'work' },
  { key: 'Marketing Specialist', verify: 'work' },
  { key: 'Entrepreneur', verify: 'work' },
  { key: 'Finance Analyst', verify: 'work' },
  { key: 'Fitness & Sports', verify: 'work' },
  { key: 'Engineering', verify: 'work' },
  { key: 'Science & Research', verify: 'work' },
  { key: 'Arts & Media', verify: 'work' },
  { key: 'Food & Hospitality', verify: 'work' },
  { key: 'Skilled Trades', verify: 'work' },
  { key: 'Public Service', verify: 'work' },
  { key: 'Sales & Retail', verify: 'work' },
  { key: 'Student', verify: 'work' },
  { key: 'Homemaker', verify: 'identity' },
  { key: 'Unemployed', verify: 'identity' },
  { key: 'Retired', verify: 'identity' },
  { key: 'Other', verify: 'identity' }
];

const WORLD_KEYS = WORLDS.map((w) => w.key);
const VERIFY_BY_WORLD = Object.fromEntries(WORLDS.map((w) => [w.key, w.verify]));

function isWorld(key) {
  return WORLD_KEYS.includes(key);
}

// The verification method a world uses: 'work' (LinkedIn / work ID) or
// 'identity' (selfie) for worlds with no employer to check.
function verifyMethod(key) {
  return VERIFY_BY_WORLD[key] || 'identity';
}

// Coerce an incoming profession value to a valid world key (unknown → 'Other').
function toWorld(key) {
  return isWorld(key) ? key : 'Other';
}

module.exports = { WORLDS, WORLD_KEYS, isWorld, verifyMethod, toWorld };
