import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata = buildScryMetadata({
  title: 'Docs',
  ogTitle: 'Scry Docs',
  eyebrow: 'HELP & DOCS',
  description:
    'Learn how Scry turns live market data, independent analyst reviews, and permanent Solana proofs into verifiable research.',
  badge: 'Plain-English Docs',
  path: '/documentation',
});

export default function DocumentationLayout({ children }: { children: ReactNode }) {
  return children;
}
