import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Scry Workspace',
  ogTitle: 'Scry Research Command Center',
  eyebrow: 'SCRY APP',
  description: 'Run independent Analyst Council inquiries, monitor live CoinGecko markets, and publish verified records on Solana.',
  path: '/app',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
