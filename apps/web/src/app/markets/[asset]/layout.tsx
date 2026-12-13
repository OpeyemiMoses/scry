import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { formatUsd, SCRY_API_BASE } from '@/lib/api';
import { buildScryMetadata } from '@/lib/og';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ asset: string }>;
}): Promise<Metadata> {
  const { asset } = await params;
  try {
    const res = await fetch(
      `${SCRY_API_BASE}/api/v1/markets/assets/${encodeURIComponent(asset)}`,
      {
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (res.ok) {
      const json = (await res.json()) as {
        ok?: boolean;
        data?: {
          name?: string;
          symbol?: string;
          market_cap_rank?: number | null;
          market_data?: { current_price?: { usd?: number } };
        };
      };
      if (json.ok && json.data?.name) {
        const sym = (json.data.symbol || asset).toUpperCase();
        const price = json.data.market_data?.current_price?.usd;
        const badge = price != null ? `${sym} ${formatUsd(price)}` : sym;
        return buildScryMetadata({
          title: `${json.data.name} (${sym}) Market Intelligence`,
          ogTitle: `${json.data.name} (${sym})`,
          eyebrow: 'ASSET INTELLIGENCE',
          description: `Live CoinGecko pricing, historical market charts, liquidity structure, and verified research dossiers for ${json.data.name}.`,
          badge,
          path: `/markets/${asset}`,
        });
      }
    }
  } catch {
    // Fallback below
  }

  const label = asset.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return buildScryMetadata({
    title: `${label} Market Intelligence`,
    ogTitle: label,
    eyebrow: 'ASSET INTELLIGENCE',
    description: `Explore live CoinGecko market data, charts, and verifiable analyst research for ${label}.`,
    path: `/markets/${asset}`,
  });
}

export default function AssetDetailLayout({ children }: { children: ReactNode }) {
  return children;
}
