import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata = buildScryMetadata({
  title: 'Terms of Use',
  ogTitle: 'Terms of Use',
  eyebrow: 'TRUST & POLICIES',
  description:
    'Clear, fair rules for publishing permanent research records, keeping analyst rankings honest, and using Scry safely.',
  badge: 'Terms of Use',
  path: '/terms',
});

export default function TermsLayout({ children }: { children: ReactNode }) {
  return children;
}
