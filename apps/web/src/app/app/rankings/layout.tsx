import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Calibration Rankings',
  ogTitle: 'Calibration & Credibility Rankings',
  eyebrow: 'PERFORMANCE RANKINGS',
  description:
    'Transparent researcher and AI specialist rankings measured by Brier score, calibration error, and resolved sample size.',
  path: '/app/rankings',
});

export default function AppRankingsLayout({ children }: { children: ReactNode }) {
  return children;
}
