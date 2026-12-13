import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Bounties & Plans',
  ogTitle: 'Research Bounties & Economy',
  eyebrow: 'RESEARCH ECONOMY',
  description: 'Fund objective research bounties on Solana and submit verified dossiers to open requests.',
  path: '/app/economy',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
