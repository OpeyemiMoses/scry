import { PublicInfoShell } from '@/components/PublicInfoShell';
import { ScryCard } from '@/components/ScryCard';
import { SOLANA_NETWORK, SOLANA_PROGRAM_ID } from '@/lib/api';

const ENDPOINTS = [
  'GET  /api/v1/markets/search?q=solana',
  'GET  /api/v1/markets/assets?ids=solana,bitcoin,ethereum',
  'GET  /api/v1/markets/pools?network=solana&mode=trending',
  'POST /api/v1/research/inquiries',
  'POST /api/v1/research/inquiries/:id/run',
  'GET  /api/v1/research/runs/:id/events (SSE)',
  'GET  /api/v1/dossiers/:id/verify',
  'GET  /api/v1/dossiers/:id/reconstruct',
  'POST /api/v1/forecasts',
  'GET  /api/v1/rankings',
];

export default function DocumentationPage() {
  return (
    <PublicInfoShell
      eyebrow="Documentation"
      title="Scry Architecture & API Reference"
      lead="Inspect the live REST endpoints, Server-Sent Events streams, CoinGecko data pipeline, and Solana Anchor commitment program."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Versioned API Endpoints (/api/v1)</h2>
          <pre className="mt-4 overflow-x-auto rounded-[14px] bg-[#092416] p-4 font-mono text-[12px] leading-relaxed text-[#C8F0D2]">
            {ENDPOINTS.join('\n')}
          </pre>
        </ScryCard>

        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Solana Anchor Program ({SOLANA_NETWORK})</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#526A5D]">
            Deterministic PDAs store compact cryptographic commitments for researchers, dossiers, revisions, evidence roots, forecasts, outcomes, disputes, and bounties.
          </p>
          <div className="mt-4 rounded-[14px] bg-[#F5F9F5] p-4 font-mono text-[12px] text-[#0D3B22]">
            <div>Program ID: {SOLANA_PROGRAM_ID}</div>
            <div className="mt-1 text-[#5A7063]">Instructions: 14 | Deterministic PDAs: 10</div>
          </div>
        </ScryCard>
      </div>
    </PublicInfoShell>
  );
}
