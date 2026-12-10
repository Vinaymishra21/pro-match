// Shared brand gradients for the PRISM design system. Tuples are typed for
// expo-linear-gradient's `colors` prop.

export const gradients = {
  // Signature claret gradient — used sparingly (hero moments, likes).
  brand: ['#C9425A', '#A8304D', '#8E2440'] as [string, string, string],
  // Premium / Pro — champagne.
  gold: ['#C49B57', '#E1C68E', '#EAD5A4'] as [string, string, string],
  // Dusk — the Likes "locked" mystery state.
  aurora: ['#3B2A4A', '#6B3A5C', '#A8566B'] as [string, string, string],
  // Soft light surface gradient for screen backgrounds.
  surface: ['#F4F8FF', '#EAF1F8'] as [string, string],
  // Dark romantic overlay for image-backed hero screens.
  nightFade: ['rgba(8,4,7,0)', 'rgba(8,4,7,0.85)'] as [string, string]
} as const;
