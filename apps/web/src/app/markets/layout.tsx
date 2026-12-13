import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Live Markets',
  ogTitle: 'Live Market Intelligence',
  eyebrow: 'MARKET INTELLIGENCE',
  description: 'Search thousands of assets with real-time CoinGecko prices, historical charts, liquidity depth, and linked research.',
  path: '/markets',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
