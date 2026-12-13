import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Markets',
  ogTitle: 'Live Market Explorer',
  eyebrow: 'MARKET INTELLIGENCE',
  description: 'Browse live CoinGecko prices, search thousands of tokens, and open interactive historical charts.',
  path: '/app/markets',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
