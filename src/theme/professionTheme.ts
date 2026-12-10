// PRISM design system: every profession owns a signature gradient + emoji +
// accent. This is the visual heart of the app's USP — your profession literally
// colours your experience, and exploring others shifts the spectrum.
//
// `gradient` is a 2–3 stop array consumable directly by expo-linear-gradient.
// `accent` is a solid colour for chips/borders/text on light surfaces.
// `soft` is a translucent tint for backgrounds.

export type ProfessionTheme = {
  emoji: string;
  accent: string;
  soft: string;
  gradient: [string, string, ...string[]];
};

const THEMES: Record<string, ProfessionTheme> = {
  'Software Engineer': {
    emoji: '💻',
    accent: '#4F46E5',
    soft: 'rgba(79,70,229,0.12)',
    gradient: ['#6366F1', '#22D3EE']
  },
  Doctor: {
    emoji: '🩺',
    accent: '#0EA5A4',
    soft: 'rgba(14,165,164,0.12)',
    gradient: ['#14B8A6', '#10B981']
  },
  Teacher: {
    emoji: '📚',
    accent: '#D97706',
    soft: 'rgba(217,119,6,0.12)',
    gradient: ['#F59E0B', '#FB923C']
  },
  Lawyer: {
    emoji: '⚖️',
    accent: '#475569',
    soft: 'rgba(71,85,105,0.14)',
    gradient: ['#334155', '#64748B', '#CA8A04']
  },
  Designer: {
    emoji: '🎨',
    accent: '#A21CAF',
    soft: 'rgba(162,28,175,0.12)',
    gradient: ['#D946EF', '#8B5CF6']
  },
  'Marketing Specialist': {
    emoji: '📣',
    accent: '#E11D48',
    soft: 'rgba(225,29,72,0.12)',
    gradient: ['#FB7185', '#F43F5E']
  },
  Entrepreneur: {
    emoji: '🚀',
    accent: '#EA580C',
    soft: 'rgba(234,88,12,0.12)',
    gradient: ['#F97316', '#EF4444']
  },
  'Finance Analyst': {
    emoji: '📈',
    accent: '#059669',
    soft: 'rgba(5,150,105,0.12)',
    gradient: ['#10B981', '#CA8A04']
  },
  'Fitness & Sports': {
    emoji: '🏋️',
    accent: '#E11D48',
    soft: 'rgba(225,29,72,0.12)',
    gradient: ['#F43F5E', '#F97316']
  },
  Engineering: {
    emoji: '⚙️',
    accent: '#0284C7',
    soft: 'rgba(2,132,199,0.12)',
    gradient: ['#64748B', '#0EA5E9']
  },
  'Science & Research': {
    emoji: '🔬',
    accent: '#0891B2',
    soft: 'rgba(8,145,178,0.12)',
    gradient: ['#84CC16', '#06B6D4']
  },
  'Arts & Media': {
    emoji: '🎭',
    accent: '#DB2777',
    soft: 'rgba(219,39,119,0.12)',
    gradient: ['#F472B6', '#A855F7']
  },
  'Food & Hospitality': {
    emoji: '🍳',
    accent: '#EA580C',
    soft: 'rgba(234,88,12,0.12)',
    gradient: ['#FB7185', '#F59E0B']
  },
  'Skilled Trades': {
    emoji: '🔧',
    accent: '#B45309',
    soft: 'rgba(180,83,9,0.14)',
    gradient: ['#F59E0B', '#475569']
  },
  'Public Service': {
    emoji: '🛡️',
    accent: '#1D4ED8',
    soft: 'rgba(29,78,216,0.12)',
    gradient: ['#1E3A8A', '#2563EB', '#CA8A04']
  },
  'Sales & Retail': {
    emoji: '🛍️',
    accent: '#DB2777',
    soft: 'rgba(219,39,119,0.12)',
    gradient: ['#EC4899', '#F43F5E']
  },
  Student: {
    emoji: '🎓',
    accent: '#7C3AED',
    soft: 'rgba(124,58,237,0.12)',
    gradient: ['#8B5CF6', '#38BDF8']
  },
  Homemaker: {
    emoji: '🏡',
    accent: '#E11D48',
    soft: 'rgba(225,29,72,0.12)',
    gradient: ['#FB7185', '#FBBF24']
  },
  Unemployed: {
    emoji: '🌱',
    accent: '#059669',
    soft: 'rgba(5,150,105,0.12)',
    gradient: ['#34D399', '#10B981']
  },
  Retired: {
    emoji: '🌇',
    accent: '#D97706',
    soft: 'rgba(217,119,6,0.12)',
    gradient: ['#F59E0B', '#EF4444']
  },
  Other: {
    emoji: '✨',
    accent: '#E76F51',
    soft: 'rgba(231,111,81,0.12)',
    gradient: ['#E76F51', '#F4A261']
  }
};

const DEFAULT_THEME: ProfessionTheme = {
  emoji: '✨',
  accent: '#E76F51',
  soft: 'rgba(231,111,81,0.12)',
  gradient: ['#E76F51', '#F4A261']
};

export function professionTheme(profession?: string | null): ProfessionTheme {
  if (!profession) return DEFAULT_THEME;
  return THEMES[profession] || DEFAULT_THEME;
}

export function professionEmoji(profession?: string | null): string {
  return professionTheme(profession).emoji;
}

// Blend a hex colour toward white so a world's accent stays legible as text on a
// dark scrim (some worlds — Lawyer, Public Service — have dark gradient stops).
export function lighten(hex: string, amount = 0.55, alpha = 1): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((ch) => ch + ch).join('') : h;
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const mix = (ch: number) => Math.round(ch + (255 - ch) * amount);
  return alpha >= 1 ? `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})` : `rgba(${mix(r)}, ${mix(g)}, ${mix(b)}, ${alpha})`;
}

// A bright, readable PRISM colour for a profession's chip TEXT on dark surfaces.
export function worldTextColor(profession?: string | null): string {
  return lighten(professionTheme(profession).gradient[0], 0.55);
}
