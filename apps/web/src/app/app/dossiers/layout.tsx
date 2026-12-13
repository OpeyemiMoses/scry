import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'My Dossiers',
  ogTitle: 'My Authored Dossiers',
  eyebrow: 'WORKSPACE DOSSIERS',
  description: 'Manage your drafted research reports, published dossiers, and verified Solana proof records.',
  path: '/app/dossiers',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
