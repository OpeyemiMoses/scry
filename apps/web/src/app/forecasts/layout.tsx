import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Public Forecasts',
  ogTitle: 'Verifiable Market Forecasts',
  eyebrow: 'FORECAST ACCOUNTABILITY',
  description: 'Track measurable market predictions locked at publication and graded automatically against live CoinGecko outcomes.',
  path: '/forecasts',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
