// Profession taxonomy. A "world" is the canonical, matchable bucket stored on
// user.profession (discovery + PRISM theming key on it). The specific role a
// user picks/types (e.g. "Powerlifter") is stored separately on user.jobTitle.
//
// Matching happens on the WORLD, so "Powerlifter" and "Weightlifter" (both in
// the Fitness world) meet each other. Unknown free-text lands in "Other" and is
// mapped to a world by an admin later.
//
// verify: 'work' → LinkedIn / work-ID review. 'identity' → selfie review, for
// worlds with no employer to verify (homemaker, unemployed, retired, other).

export type VerifyMethod = 'work' | 'identity';

export interface ProfessionWorld {
  key: string; // canonical — stored in user.profession, must have a THEMES entry
  emoji: string;
  verify: VerifyMethod;
  titles: string[]; // specific roles in this world (search terms + suggestions)
}

export const WORLDS: ProfessionWorld[] = [
  { key: 'Software Engineer', emoji: '💻', verify: 'work', titles: ['Software Engineer', 'Developer', 'Frontend Developer', 'Backend Developer', 'Full-stack Developer', 'Mobile Developer', 'DevOps Engineer', 'Data Scientist', 'Data Analyst', 'ML Engineer', 'QA Engineer', 'SDE', 'Programmer', 'IT Professional', 'System Administrator', 'Cybersecurity Analyst', 'Cloud Engineer'] },
  { key: 'Doctor', emoji: '🩺', verify: 'work', titles: ['Doctor', 'Physician', 'Surgeon', 'Nurse', 'Dentist', 'Pharmacist', 'Physiotherapist', 'Psychologist', 'Psychiatrist', 'Veterinarian', 'Paramedic', 'Radiologist', 'Dietitian', 'Medical Student', 'Healthcare Worker'] },
  { key: 'Teacher', emoji: '📚', verify: 'work', titles: ['Teacher', 'Professor', 'Lecturer', 'Tutor', 'Principal', 'Educator', 'Trainer', 'Academic Coach', 'Counsellor', 'Librarian'] },
  { key: 'Lawyer', emoji: '⚖️', verify: 'work', titles: ['Lawyer', 'Advocate', 'Attorney', 'Solicitor', 'Barrister', 'Paralegal', 'Legal Advisor', 'Judge', 'Notary'] },
  { key: 'Designer', emoji: '🎨', verify: 'work', titles: ['Designer', 'UX Designer', 'UI Designer', 'Product Designer', 'Graphic Designer', 'Illustrator', 'Architect', 'Interior Designer', 'Fashion Designer', 'Animator', 'Motion Designer'] },
  { key: 'Marketing Specialist', emoji: '📣', verify: 'work', titles: ['Marketing Specialist', 'Marketer', 'Digital Marketer', 'Growth Marketer', 'PR Specialist', 'Social Media Manager', 'Content Marketer', 'SEO Specialist', 'Brand Manager', 'Copywriter'] },
  { key: 'Entrepreneur', emoji: '🚀', verify: 'work', titles: ['Entrepreneur', 'Founder', 'Co-founder', 'CEO', 'Business Owner', 'Startup Founder', 'Consultant', 'Product Manager', 'Project Manager', 'Operations Manager', 'Freelancer'] },
  { key: 'Finance Analyst', emoji: '📈', verify: 'work', titles: ['Finance Analyst', 'Accountant', 'Chartered Accountant', 'Investment Banker', 'Financial Advisor', 'Auditor', 'Actuary', 'Investor', 'Trader', 'Economist', 'Bank Manager'] },
  { key: 'Fitness & Sports', emoji: '🏋️', verify: 'work', titles: ['Personal Trainer', 'Fitness Coach', 'Powerlifter', 'Weightlifter', 'Bodybuilder', 'Athlete', 'Yoga Instructor', 'Gym Owner', 'Sportsperson', 'Cricketer', 'Footballer', 'Runner', 'Sports Dietitian', 'Physical Trainer'] },
  { key: 'Engineering', emoji: '⚙️', verify: 'work', titles: ['Mechanical Engineer', 'Civil Engineer', 'Electrical Engineer', 'Chemical Engineer', 'Aerospace Engineer', 'Industrial Engineer', 'Site Engineer', 'Structural Engineer', 'Engineer'] },
  { key: 'Science & Research', emoji: '🔬', verify: 'work', titles: ['Scientist', 'Researcher', 'Biologist', 'Chemist', 'Physicist', 'Lab Technician', 'Research Scholar', 'PhD Student', 'Environmentalist'] },
  { key: 'Arts & Media', emoji: '🎭', verify: 'work', titles: ['Actor', 'Musician', 'Singer', 'Writer', 'Author', 'Journalist', 'Photographer', 'Filmmaker', 'Editor', 'Content Creator', 'YouTuber', 'Dancer', 'Artist', 'Producer'] },
  { key: 'Food & Hospitality', emoji: '🍳', verify: 'work', titles: ['Chef', 'Cook', 'Baker', 'Restaurateur', 'Hotelier', 'Barista', 'Bartender', 'Sommelier', 'Caterer', 'Waiter', 'Hospitality Manager'] },
  { key: 'Skilled Trades', emoji: '🔧', verify: 'work', titles: ['Driver', 'Electrician', 'Plumber', 'Mechanic', 'Carpenter', 'Technician', 'Welder', 'Painter', 'Machinist', 'Fitter', 'Tailor', 'Barber', 'Beautician'] },
  { key: 'Public Service', emoji: '🛡️', verify: 'work', titles: ['Police Officer', 'Army', 'Navy', 'Air Force', 'Firefighter', 'Civil Servant', 'IAS Officer', 'IPS Officer', 'Government Employee', 'Social Worker', 'Pilot', 'Cabin Crew'] },
  { key: 'Sales & Retail', emoji: '🛍️', verify: 'work', titles: ['Sales Executive', 'Salesperson', 'Retailer', 'Shop Owner', 'Store Manager', 'Real Estate Agent', 'Insurance Agent', 'Business Development'] },
  { key: 'Student', emoji: '🎓', verify: 'work', titles: ['Student', 'College Student', 'University Student', 'Intern', 'Fresher', 'Graduate'] },
  { key: 'Homemaker', emoji: '🏡', verify: 'identity', titles: ['Homemaker', 'House Maker', 'Housewife', 'Househusband', 'Stay-at-home Parent'] },
  { key: 'Unemployed', emoji: '🌱', verify: 'identity', titles: ['Unemployed', 'Between Jobs', 'Job Seeker', 'Looking for Work'] },
  { key: 'Retired', emoji: '🌇', verify: 'identity', titles: ['Retired', 'Pensioner'] },
  { key: 'Other', emoji: '✨', verify: 'identity', titles: ['Other'] }
];

export const WORLD_KEYS = WORLDS.map((w) => w.key);

// Back-compat: existing code imports PROFESSIONS as the selectable list.
export const PROFESSIONS = WORLD_KEYS;

const WORLD_BY_KEY: Record<string, ProfessionWorld> = Object.fromEntries(WORLDS.map((w) => [w.key, w]));

// title/synonym (lowercased) -> world key. Built from every world's titles, plus
// the world key itself. Admin-added aliases extend this server-side at runtime.
export const TITLE_INDEX: Record<string, string> = (() => {
  const idx: Record<string, string> = {};
  for (const w of WORLDS) {
    idx[w.key.toLowerCase()] = w.key;
    for (const t of w.titles) idx[t.toLowerCase()] = w.key;
  }
  return idx;
})();

// Resolve any free-text role to a world key; unknown → 'Other'.
export function resolveWorld(input?: string | null): string {
  const norm = String(input || '').trim().toLowerCase();
  if (!norm) return 'Other';
  return TITLE_INDEX[norm] || 'Other';
}

export function worldVerifyMethod(worldKey?: string | null): VerifyMethod {
  return (worldKey && WORLD_BY_KEY[worldKey]?.verify) || 'identity';
}
