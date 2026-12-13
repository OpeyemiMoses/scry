import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Discover Intelligence',
  ogTitle: 'Discover Verifiable Research',
  eyebrow: 'PUBLIC DISCOVERY',
  description: 'Explore published research dossiers, active forecasts, calibration rankings, and specialist analysts across Scry.',
  path: '/discover',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
