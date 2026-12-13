import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Terms of Service',
  ogTitle: 'Terms & Accountability Rules',
  eyebrow: 'TERMS OF SERVICE',
  description: 'Platform terms, immutable publication rules, and transparent dispute resolution policies on Scry.',
  path: '/terms',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
