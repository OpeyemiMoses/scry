import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Methodology',
  ogTitle: 'Verification & Grading Methodology',
  eyebrow: 'METHODOLOGY',
  description: 'How Scry freezes CoinGecko evidence snapshots, runs blind analyst councils, and grades calibration fairly.',
  path: '/methodology',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
