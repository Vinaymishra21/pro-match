// Unified theme palettes for the light/dark theme system. Every screen reads
// these via useTheme(); change colours here, not in screens.
//
// Visual language ("Atelier"): see the palette notes above darkTheme below.
// Signature details live in components: WovenBackdrop (soft radial glows + a
// faint woven-thread texture) and GradientButton's `ink` variant.

import { Platform } from 'react-native';

export type ThemeColors = {
  // Backgrounds
  /** Base screen background (alias of `background`). */
  bg: string;
  /** Base screen background (alias of `bg`). */
  background: string;
  /** Full-screen backdrop gradient (see components/DarkBackground). */
  bgGradient: [string, string, string];
  /** Solid elevated card. */
  card: string;
  /** Translucent card/panel wash. */
  surface: string;
  /** Stronger translucent wash (hover/active panels). */
  surfaceStrong: string;
  /** Text-input background. */
  inputBg: string;

  // Text
  text: string;
  textDim: string;
  textMuted: string;
  /** Decorative/disabled text — intentionally below AA in both modes. */
  textFaint: string;

  // Lines
  border: string;
  borderStrong: string;

  // Brand (coral pink → magenta) — identical hue family in both modes
  primary: string;
  primary2: string;
  /** Legacy alias (colorsDark.secondary) — same value as `brandText`. */
  secondary: string;
  brandGradient: [string, string];
  /** Brand-tinted text that must stay readable on `bg`. */
  brandText: string;
  brandSoft: string;
  brandBorder: string;

  // Pro / premium gold
  gold: string;
  goldGradient: [string, string];

  // Semantic
  success: string;
  danger: string;

  white: string;

  // Ambient (DarkBackground orbs + elevation)
  /** Default tint of the top-left backdrop orb. */
  orbTop: string;
  /** Tint of the bottom-right backdrop orb. */
  orbBottom: string;
  /** shadowColor for elevation — light mode uses gentle shadows where dark uses glows. */
  shadow: string;

  // Atelier — the quiet luxury primary: a solid ink pill (ivory in dark mode).
  /** Fill for the primary "ink" button / active chip. */
  ink: string;
  /** Text/icon colour on an `ink` fill. */
  onInk: string;
  /** Champagne hairline for premium/Pro surfaces. */
  champagneLine: string;
};

// ————————————————————————————————————————————————————————————————————————
// ATELIER palette (Dec 2026 redesign). Quiet luxury: ivory paper + aubergine
// ink, a deep claret-rose brand used sparingly (hearts, likes, key moments),
// and champagne for Pro. Primary actions are solid ink pills, not gradients.
// Text tiers meet WCAG AA on `bg` except `textFaint` (decorative).
// ————————————————————————————————————————————————————————————————————————
export const darkTheme: ThemeColors = {
  // Backgrounds — midnight aubergine, never pure black
  bg: '#0D0A10',
  background: '#0D0A10',
  bgGradient: ['#16101B', '#0D0A10', '#140B12'],
  card: '#18121D',
  surface: 'rgba(246,241,234,0.05)',
  surfaceStrong: 'rgba(246,241,234,0.08)',
  inputBg: 'rgba(246,241,234,0.05)',

  // Text — warm ivory, not pure white
  text: '#F6F1EA',
  textDim: 'rgba(246,241,234,0.76)',
  textMuted: 'rgba(246,241,234,0.52)',
  textFaint: 'rgba(246,241,234,0.32)',

  // Lines
  border: 'rgba(246,241,234,0.09)',
  borderStrong: 'rgba(246,241,234,0.16)',

  // Brand — claret rose
  primary: '#E0566C',
  primary2: '#A8304D',
  secondary: '#EE8E9D',
  brandGradient: ['#E0566C', '#A8304D'],
  brandText: '#EE8E9D',
  brandSoft: 'rgba(224,86,108,0.14)',
  brandBorder: 'rgba(224,86,108,0.38)',

  // Champagne
  gold: '#D9B878',
  goldGradient: ['#EAD5A4', '#C49B57'],

  success: '#6FCF9B',
  danger: '#F08A96',

  white: '#FFFFFF',

  orbTop: 'rgba(224,86,108,0.16)',
  orbBottom: 'rgba(196,155,87,0.10)',
  shadow: '#000000',

  ink: '#F6F1EA',
  onInk: '#14101A',
  champagneLine: 'rgba(217,184,120,0.32)'
};

export const lightTheme: ThemeColors = {
  // Backgrounds — ivory paper with a warm white card
  bg: '#F7F3ED',
  background: '#F7F3ED',
  bgGradient: ['#F9F4EE', '#F7F3ED', '#F5EEE8'],
  card: '#FFFDF9',
  surface: 'rgba(26,20,32,0.045)',
  surfaceStrong: 'rgba(26,20,32,0.075)',
  inputBg: 'rgba(26,20,32,0.045)',

  // Text — aubergine ink
  text: '#1A1420', // ~16:1 on bg
  textDim: 'rgba(26,20,32,0.78)',
  textMuted: 'rgba(26,20,32,0.60)', // AA
  textFaint: 'rgba(26,20,32,0.38)',

  // Lines — hairlines carry the layout, not heavy fills
  border: 'rgba(26,20,32,0.09)',
  borderStrong: 'rgba(26,20,32,0.17)',

  // Brand — deeper claret so it reads as couture, not candy
  primary: '#C23A52',
  primary2: '#8E2440',
  secondary: '#A42C45',
  brandGradient: ['#C9425A', '#8E2440'],
  brandText: '#A42C45', // AA on ivory
  brandSoft: 'rgba(194,58,82,0.08)',
  brandBorder: 'rgba(194,58,82,0.30)',

  // Champagne — text tone deepened for AA on ivory
  gold: '#8A6424',
  goldGradient: ['#E8D3A2', '#C49B57'],

  success: '#2F6B4F',
  danger: '#B42335',

  white: '#FFFFFF',

  orbTop: 'rgba(194,58,82,0.07)',
  orbBottom: 'rgba(196,155,87,0.10)',
  // Android elevation renders shadowColor hard (ignores opacity) — keep it soft there.
  shadow: Platform.OS === 'android' ? '#B9AEBF' : '#1A1420',

  ink: '#1A1420',
  onInk: '#F7F3ED',
  champagneLine: 'rgba(138,100,36,0.28)'
};
