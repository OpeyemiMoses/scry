import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata = buildScryMetadata({
  title: 'Disclaimers',
  ogTitle: 'Important Disclaimers',
  eyebrow: 'RISK & DATA NOTICES',
  description:
    'Important everyday reminders about financial risk, AI and human analyst limitations, live CoinGecko market data, and test network proofs.',
  badge: 'Disclaimers',
  path: '/disclaimers',
});

export default function DisclaimersLayout({ children }: { children: ReactNode }) {
  return children;
}
