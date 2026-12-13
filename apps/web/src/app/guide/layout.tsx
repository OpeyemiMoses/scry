import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata = buildScryMetadata({
  title: 'How to Use Scry',
  ogTitle: 'How to Use Scry',
  eyebrow: 'USER GUIDE',
  description:
    'Step-by-step guide to exploring live markets, starting an Analyst Council inquiry, publishing verified dossiers, and tracking forecasts.',
  badge: 'Step-by-Step Guide',
  path: '/guide',
});

export default function GuideLayout({ children }: { children: ReactNode }) {
  return children;
}
