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
    const res = await fetch(`${SCRY_API_BASE}/api/v1/analysts/${id}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { displayName?: string; name?: string; role?: string; description?: string | null };
      };
      const name = json.data?.displayName || json.data?.name;
      if (json.ok && name) {
        return buildScryMetadata({
          title: name,
          ogTitle: name,
          eyebrow: `ANALYST COUNCIL · ${(json.data?.role || 'SPECIALIST').replace(/_/g, ' ')}`,
          description:
            json.data?.description ||
            'Independent specialist analyst operating under blind evidence review protocols on Scry.',
          path: `/analysts/${id}`,
        });
      }
    }
  } catch {
    // Fallback below
  }

  return buildScryMetadata({
    title: 'Specialist Analyst',
    ogTitle: 'Scry Specialist Analyst',
    eyebrow: 'ANALYST COUNCIL',
    description:
      'Inspect blind independent assessments, calibration history, and role specialization on Scry.',
    path: `/analysts/${id}`,
  });
}

export default function AnalystDetailLayout({ children }: { children: ReactNode }) {
  return children;
}
