import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata = buildScryMetadata({
  title: 'Privacy Policy',
  ogTitle: 'Privacy Policy',
  eyebrow: 'TRUST & PRIVACY',
  description:
    'Plain-English explanation of what stays private in your workspace, what becomes public when you publish, and how your wallet stays yours.',
  badge: 'Privacy Policy',
  path: '/privacy',
});

export default function PrivacyLayout({ children }: { children: ReactNode }) {
  return children;
}
