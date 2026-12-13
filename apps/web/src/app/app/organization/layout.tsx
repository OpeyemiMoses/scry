import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Organization Workspace',
  ogTitle: 'Private Team Workspaces',
  eyebrow: 'ORGANIZATIONS',
  description: 'Collaborate privately on internal dossiers with strict offchain isolation until explicit publication.',
  path: '/app/organization',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
