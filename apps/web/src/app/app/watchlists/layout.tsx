import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Watchlists',
  ogTitle: 'Live Asset Watchlists',
  eyebrow: 'WATCHLISTS',
  description: 'Track live CoinGecko prices, 24h performance, and jump straight into research across your watched assets.',
  path: '/app/watchlists',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
