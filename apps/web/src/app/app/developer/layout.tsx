import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Developer API Keys',
  ogTitle: 'API Keys & Webhooks',
  eyebrow: 'DEVELOPER WORKSPACE',
  description: 'Mint scoped API keys and configure signed webhooks for external AI research systems.',
  path: '/app/developer',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
