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
    const res = await fetch(`${SCRY_API_BASE}/api/v1/forecasts/${id}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { subject?: string; confidence?: number; status?: string };
      };
      if (json.ok && json.data?.subject) {
        return buildScryMetadata({
          title: json.data.subject,
          ogTitle: json.data.subject,
          eyebrow: 'MEASURABLE MARKET FORECAST',
          description:
            'Immutable forecast with locked CoinGecko evaluation rules, stated probability, and transparent outcome grading.',
          badge: `${Math.round((json.data.confidence ?? 0) * 100)}% Confidence`,
          path: `/forecasts/${id}`,
        });
      }
    }
  } catch {
    // Fallback below
  }

  return buildScryMetadata({
    title: 'Public Forecast',
    ogTitle: 'Verifiable Market Forecast',
    eyebrow: 'MEASURABLE MARKET FORECAST',
    description:
      'Every Scry forecast locks its evaluation criteria at publication and grades automatically against live CoinGecko outcomes.',
    path: `/forecasts/${id}`,
  });
}

export default function ForecastDetailLayout({ children }: { children: ReactNode }) {
  return children;
}
