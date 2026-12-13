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
    const res = await fetch(`${SCRY_API_BASE}/api/v1/researchers/${id}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        ok?: boolean;
        data?: {
          profile?: { displayName?: string; handle?: string; bio?: string | null };
          dossiers?: unknown[];
        };
      };
      if (json.ok && json.data?.profile?.displayName) {
        const handle = json.data.profile.handle ? `@${json.data.profile.handle}` : undefined;
        return buildScryMetadata({
          title: `${json.data.profile.displayName} (${handle || 'Researcher'})`,
          ogTitle: json.data.profile.displayName,
          eyebrow: 'RESEARCHER TRACK RECORD',
          description:
            json.data.profile.bio ||
            `Inspect verified dossiers, forecasts, and calibration history for ${json.data.profile.displayName} on Scry.`,
          badge: handle,
          path: `/researchers/${id}`,
        });
      }
    }
  } catch {
    // Fallback below
  }

  return buildScryMetadata({
    title: 'Researcher Profile',
    ogTitle: 'Verified Researcher Track Record',
    eyebrow: 'RESEARCHER TRACK RECORD',
    description:
      'Transparent performance history measured strictly from published research and resolved CoinGecko outcomes.',
    path: `/researchers/${id}`,
  });
}

export default function ResearcherDetailLayout({ children }: { children: ReactNode }) {
  return children;
}
