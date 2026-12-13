import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { buildScryMetadata } from '@/lib/og';

export const metadata: Metadata = buildScryMetadata({
  title: 'Research Workspace',
  ogTitle: 'Research Workspace',
  eyebrow: 'RESEARCH ENGINE',
  description: 'Create structured market inquiries, inspect blind specialist debates, and synthesize verifiable dossiers.',
  path: '/app/research',
});

export default function SectionLayout({ children }: { children: ReactNode }) {
  return children;
}
