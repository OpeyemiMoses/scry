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
        data?: { title?: string; publicationState?: string };
      };
      if (json.ok && json.data?.title) {
        return buildScryMetadata({
          title: `Verify: ${json.data.title}`,
          ogTitle: json.data.title,
          eyebrow: 'INDEPENDENT SOLANA VERIFICATION',
          description:
            'Independently inspect canonical evidence hashes, Merkle roots, and the public Solana commitment record.',
          badge: json.data.publicationState === 'published' ? 'Solana Verified' : 'Verification Record',
          path: `/verify/${id}`,
        });
      }
    }
  } catch {
    // Fallback below
  }

  return buildScryMetadata({
    title: 'Verify Record',
    ogTitle: 'Independent Proof Verification',
    eyebrow: 'SOLANA VERIFICATION LAYER',
    description:
      'Confirm that a published research dossier and its CoinGecko evidence match the permanent public record on Solana.',
    badge: 'Cryptographic Proof',
    path: `/verify/${id}`,
  });
}

export default function VerifyDetailLayout({ children }: { children: ReactNode }) {
  return children;
}
