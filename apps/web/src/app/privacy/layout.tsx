import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Privacy Policy',
  ogTitle: 'Privacy & Data Protection',
  eyebrow: 'PRIVACY',
  description: 'How Scry protects private organization workspaces while keeping published commitments publicly verifiable.',
  path: '/privacy',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
