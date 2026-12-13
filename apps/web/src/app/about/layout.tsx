import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'About Scry',
  ogTitle: 'See Beyond the Signal.',
  eyebrow: 'ABOUT SCRY',
  description: 'Scry turns market research into inspectable, evidence-backed decisions permanently anchored on Solana.',
  path: '/about',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
