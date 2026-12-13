import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Developer Portal',
  ogTitle: 'Build on Verifiable Intelligence',
  eyebrow: 'DEVELOPER PLATFORM',
  description: 'Scoped API keys, HMAC-signed webhooks, and custom AI analyst registration for external research agents.',
  path: '/developers',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
