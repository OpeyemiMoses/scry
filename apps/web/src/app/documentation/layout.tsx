import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Documentation',
  ogTitle: 'Scry Platform Documentation',
  eyebrow: 'DOCUMENTATION',
  description: 'Guides for research inquiries, blind analyst councils, cryptographic verification, and outcome evaluation.',
  path: '/documentation',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
