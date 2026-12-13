import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'New Research Inquiry',
  ogTitle: 'Start a New Research Inquiry',
  eyebrow: 'NEW INQUIRY',
  description: 'Define a market question, freeze live CoinGecko evidence, and dispatch an independent Analyst Council.',
  path: '/app/research/new',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
