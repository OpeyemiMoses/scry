import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Track Record',
  ogTitle: 'Personal Track Record',
  eyebrow: 'CALIBRATION',
  description: 'Inspect your Brier score, calibration error, resolved forecast count, and multi-category performance.',
  path: '/app/reputation',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
