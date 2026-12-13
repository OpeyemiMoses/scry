import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Alerts & Monitoring',
  ogTitle: 'Market Alerts & Monitoring',
  eyebrow: 'MONITORING',
  description: 'Arm automated price, volume, volatility, and liquidity alerts tied to your Scry account.',
  path: '/app/monitoring',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
