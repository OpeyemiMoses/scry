import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Notifications',
  ogTitle: 'Notifications Inbox',
  eyebrow: 'NOTIFICATIONS',
  description: 'Stay updated on completed council runs, price alerts, and resolved forecast outcomes.',
  path: '/app/notifications',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
