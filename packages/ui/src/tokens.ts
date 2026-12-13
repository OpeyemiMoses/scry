export const SCRY_COLORS = {
  // Light-first White & Green Surfaces
  pureWhite: '#FFFFFF',
  mintPaper: '#F5F9F5',
  mistGreen: '#E8F5EB',
  hairlineBorder: '#D6E4DA',

  // Brand Greens (CoinGecko-aligned)
  signalGreen: '#4CD63C',
  emeraldCore: '#16A34A',
  emeraldHover: '#12853C',
  deepForest: '#0D3B22',
  obsidianPine: '#092416',
  darkBorder: '#244A34',

  // Typography & Neutrals
  bodyInk: '#16281E',
  slateSage: '#5A7063',
  mutedSage: '#869A8E',

  // Semantic Status (always pair with icons/labels, never color alone)
  verifiedGreen: '#15803D',
  verifiedBg: '#EAF8EE',
  mutedAmber: '#D9A85B',
  amberInk: '#9A6712',
  amberBg: '#FDF6E7',
  verdictRed: '#D66C68',
  redInk: '#B63B37',
  redBg: '#FDEEEE',
} as const;

export const SCRY_TYPOGRAPHY = {
  sans: 'var(--font-geist-sans, "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif)',
  mono: 'var(--font-geist-mono, "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace)',
  serif: 'var(--font-instrument-serif, "Instrument Serif", Georgia, serif)',
} as const;

export type ScryMascotState =
  | 'idle'
  | 'walk'
  | 'goggles'
  | 'excited'
  | 'wink'
  | 'thinking'
  | 'verified'
  | 'caution';
