import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Settings',
  ogTitle: 'Account & Solana Wallet Settings',
  eyebrow: 'SETTINGS',
  description: 'Manage Light or Dark appearance, notification delivery preferences, and export your dedicated Solana wallet.',
  path: '/app/settings',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
