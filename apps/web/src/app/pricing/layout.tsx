import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Plans & Economy',
  ogTitle: 'Research Economy & Plans',
  eyebrow: 'PLANS & BOUNTIES',
  description: 'Transparent subscriptions, organization workspaces, and objective research bounties settled on Solana.',
  path: '/pricing',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
