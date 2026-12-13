import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Calibration Rankings',
  ogTitle: 'Calibration & Credibility Rankings',
  eyebrow: 'PERFORMANCE RANKINGS',
  description: 'Transparent researcher and AI analyst rankings measured by Brier score, calibration error, and resolved sample size.',
  path: '/rankings',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
