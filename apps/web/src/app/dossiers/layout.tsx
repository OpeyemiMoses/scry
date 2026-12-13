import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Research Dossiers',
  ogTitle: 'Published Research Dossiers',
  eyebrow: 'DOSSIER LIBRARY',
  description: 'Inspect evidence-backed market reports debated by independent analyst councils and permanently anchored on Solana.',
  path: '/dossiers',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
