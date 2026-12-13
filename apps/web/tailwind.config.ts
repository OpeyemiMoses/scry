import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        scry: {
          white: '#FFFFFF',
          paper: '#F5F9F5',
          mint: '#EEF7F0',
          mist: '#E8F5EB',
          border: '#D6E4DA',
          signal: '#4CD63C',
          emerald: '#16A34A',
          'emerald-hover': '#12853C',
          'emerald-deep': '#107E3B',
          forest: '#0D3B22',
          pine: '#092416',
          ink: '#16281E',
          slate: '#5A7063',
          muted: '#869A8E',
          amber: '#D9A85B',
          red: '#D66C68',
        },
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        serif: ['var(--font-instrument-serif)', 'Georgia', 'serif'],
      },
      borderRadius: {
        card: '20px',
        panel: '28px',
        btn: '18px',
      },
    },
  },
  plugins: [],
};

export default config;
