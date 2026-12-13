import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Discover',
  ogTitle: 'Discover Network Research',
  eyebrow: 'PUBLIC DISCOVERY',
  description: 'Explore the latest verified dossiers, active forecasts, and specialist analysts across Scry.',
  path: '/app/discover',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
