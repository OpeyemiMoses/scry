import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Saved Bookmarks',
  ogTitle: 'Saved Research Bookmarks',
  eyebrow: 'BOOKMARKS',
  description: 'Quickly return to bookmarked dossiers, forecasts, and verified market intelligence.',
  path: '/app/bookmarks',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
