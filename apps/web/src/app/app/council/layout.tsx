import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Analyst Council',
  ogTitle: 'Configure Your Analyst Council',
  eyebrow: 'ANALYST COUNCIL',
  description: 'Twelve specialist roles analyzing frozen market evidence independently before structured synthesis.',
  path: '/app/council',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
