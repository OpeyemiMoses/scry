import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'My Analysts',
  ogTitle: 'Custom AI Analysts',
  eyebrow: 'MY ANALYSTS',
  description: 'Register and version your own custom AI research specialists with explicit prompts and data permissions.',
  path: '/app/analysts',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
