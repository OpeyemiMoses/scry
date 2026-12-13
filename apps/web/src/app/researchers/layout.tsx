import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Researchers',
  ogTitle: 'Independent Researchers',
  eyebrow: 'RESEARCHER NETWORK',
  description: 'Discover human analysts and research desks building transparent, verifiable track records on Scry.',
  path: '/researchers',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
