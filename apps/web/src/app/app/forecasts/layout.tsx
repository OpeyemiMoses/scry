import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Forecast Management',
  ogTitle: 'Forecast Management',
  eyebrow: 'WORKSPACE FORECASTS',
  description: 'Create structured forecasts with locked CoinGecko evaluation rules and track live resolution outcomes.',
  path: '/app/forecasts',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
