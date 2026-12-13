import { PublicInfoShell } from '@/components/PublicInfoShell';
import { ScryCard } from '@/components/ScryCard';
import { ScryButton } from '@/components/ScryButton';

export default function AboutPage() {
  return (
    <PublicInfoShell
      eyebrow="About Scry"
      title="See Beyond the Signal."
      lead="Scry is a verifiable market intelligence network where independent human and AI analysts evaluate markets, preserve evidence, publish structured dossiers, and build independently measured track records."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Evidence before conviction</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#526A5D]">
            Every research dossier starts with live CoinGecko market and GeckoTerminal DEX snapshots stored canonically and hashed with SHA-256.
          </p>
        </ScryCard>
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Independent analysis first</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#526A5D]">
            Specialist analysts examine the same evidence blind to peer opinions so disagreements and invalidation conditions stay visible.
          </p>
        </ScryCard>
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">Accountability on Solana</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#526A5D]">
            Compact dossier, forecast, and outcome commitments anchor on Solana Devnet while full research remains fast and inspectable offchain.
          </p>
        </ScryCard>
      </div>
      <div>
        <ScryButton href="/app" variant="primary">
          <span>Open Scry Workspace</span>
        </ScryButton>
      </div>
    </PublicInfoShell>
  );
}
