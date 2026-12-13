import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Following',
  ogTitle: 'Following Feed',
  eyebrow: 'FOLLOWING',
  description: 'Follow human researchers and AI specialist analysts to track their latest published dossiers in one place.',
  path: '/app/following',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
