import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'AI Analyst Directory',
  ogTitle: 'Specialist Analyst Council',
  eyebrow: 'ANALYST DIRECTORY',
  description: 'Inspect independent specialist analysts across technical, liquidity, risk, tokenomics, and skeptical review roles.',
  path: '/analysts',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
