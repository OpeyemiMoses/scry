export const SCRY_API_BASE =
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://127.0.0.1:4000';

export const SOLANA_PROGRAM_ID =
  process.env.NEXT_PUBLIC_SOLANA_PROGRAM_ID ||
  'CGjG8LVawxkN6bQpu9e1tMNirdKasqBDcgqQ8W4rzrMF';

export const SOLANA_NETWORK =
  process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';

export interface LiveMarketAsset {
  id: string;
  symbol: string;
  name: string;
  image?: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  total_volume: number | null;
  price_change_percentage_24h: number | null;
  high_24h?: number | null;
  low_24h?: number | null;
  last_updated?: string;
}

export interface LiveDossierSummary {
  id: string;
  slug: string;
  title: string;
  category: string;
  executiveSummary: string;
  primaryQuestion: string;
  verdict: string;
  confidence: number;
  publicationState: string;
  assets: Array<{
    symbol?: string;
    name?: string;
    coingeckoId?: string;
    network?: string;
  }>;
  createdAt: string;
  publishedAt?: string | null;
  reactionCount?: number;
  bookmarkCount?: number;
}

export interface LiveDossierDetail extends LiveDossierSummary {
  commitments?: Array<{
    id: string;
    dossierPda?: string | null;
    txSignature?: string | null;
    contentHash?: string | null;
    evidenceRootHash?: string | null;
    network?: string | null;
  }>;
  analystSubmissions?: Array<{
    id: string;
    role: string;
    conclusion: string;
    confidence: number;
    supportingArguments?: string[];
    contradictingArguments?: string[];
  }>;
}

export interface LiveAnalyst {
  id: string;
  displayName: string;
  role: string;
  kind: string;
  description?: string | null;
  specializations?: string[];
  ownerUserId?: string | null;
  isSystemDefault?: boolean;
  isPublic?: boolean;
  creatorProfile?: {
    userId: string;
    displayName: string;
    handle: string;
  } | null;
  usageUserCount?: number;
  usageRunCount?: number;
  followerCount?: number;
}

export interface LandingData {
  markets: LiveMarketAsset[];
  marketsFetchedAt: string | null;
  dossiers: LiveDossierSummary[];
  featuredDossier: LiveDossierDetail | null;
  analysts: LiveAnalyst[];
  apiOnline: boolean;
}

async function fetchApiJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${SCRY_API_BASE}${path}`, {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok?: boolean; data?: T; meta?: { retrievalTimestamp?: string } };
    if (!json.ok || json.data === undefined) return null;
    return json.data;
  } catch {
    return null;
  }
}

export async function loadLandingData(): Promise<LandingData> {
  const [marketsRes, dossiersRes, analystsRes] = await Promise.all([
    fetch(`${SCRY_API_BASE}/api/v1/markets/assets?ids=solana,bitcoin,ethereum,jupiter-exchange-solana&per_page=4`, {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(6000),
    })
      .then(async (r) => {
        if (!r.ok) return null;
        return (await r.json()) as {
          ok?: boolean;
          data?: LiveMarketAsset[];
          meta?: { retrievalTimestamp?: string };
        };
      })
      .catch(() => null),
    fetchApiJson<LiveDossierSummary[]>('/api/v1/dossiers?limit=6'),
    fetchApiJson<LiveAnalyst[]>('/api/v1/analysts'),
  ]);

  const markets = marketsRes?.ok && Array.isArray(marketsRes.data) ? marketsRes.data : [];
  const dossiers = Array.isArray(dossiersRes) ? dossiersRes : [];
  const analysts = Array.isArray(analystsRes) ? analystsRes : [];

  const targetDossierId =
    dossiers.find((d) => d.publicationState === 'published')?.id ||
    dossiers[0]?.id ||
    null;

  const featuredDossier = targetDossierId
    ? await fetchApiJson<LiveDossierDetail>(`/api/v1/dossiers/${targetDossierId}`)
    : null;

  return {
    markets,
    marketsFetchedAt: marketsRes?.meta?.retrievalTimestamp || null,
    dossiers,
    featuredDossier,
    analysts,
    apiOnline: markets.length > 0 || dossiers.length > 0 || analysts.length > 0,
  };
}

export function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'Unavailable';
  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1000) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2,
    }).format(value);
  }
  if (value >= 1) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(value);
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'Unavailable';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function shortHash(hash: string | null | undefined, lead = 8, tail = 6): string {
  if (!hash) return 'Unavailable';
  if (hash.length <= lead + tail + 3) return hash;
  return `${hash.slice(0, lead)}...${hash.slice(-tail)}`;
}

export function explorerAddressUrl(address: string): string {
  const cluster = SOLANA_NETWORK === 'mainnet-beta' ? '' : `?cluster=${SOLANA_NETWORK}`;
  return `https://explorer.solana.com/address/${address}${cluster}`;
}
