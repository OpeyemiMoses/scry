import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SCRY_API_BASE } from '@/lib/api';
import { buildScryMetadata } from '@/lib/og';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const res = await fetch(`${SCRY_API_BASE}/api/v1/dossiers/${id}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        ok?: boolean;
        data?: {
          title?: string;
          executiveSummary?: string;
          verdict?: string;
          confidence?: number;
          category?: string;
        };
      };
      if (json.ok && json.data?.title) {
        const verdictLabel = json.data.verdict
          ? `${json.data.verdict.replace(/_/g, ' ')} · ${Math.round((json.data.confidence ?? 0) * 100)}%`
          : undefined;
        return buildScryMetadata({
          title: json.data.title,
          ogTitle: json.data.title,
          eyebrow: `RESEARCH DOSSIER · ${(json.data.category || 'MARKET INTELLIGENCE').replace(/_/g, ' ')}`,
          description:
            json.data.executiveSummary ||
            'Evidence-backed research dossier with independent analyst council review and Solana verification.',
          badge: verdictLabel,
          path: `/dossiers/${id}`,
        });
      }
    }
  } catch {
    // Fallback to clean generic dossier preview
  }

  return buildScryMetadata({
    title: 'Research Dossier',
    ogTitle: 'Verified Research Dossier',
    eyebrow: 'RESEARCH DOSSIER',
    description:
      'Inspect independent analyst submissions, preserved CoinGecko evidence, and permanent Solana verification.',
    path: `/dossiers/${id}`,
  });
}

export default function DossierDetailLayout({ children }: { children: ReactNode }) {
  return children;
}
