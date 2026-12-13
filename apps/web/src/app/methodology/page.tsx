import { PublicInfoShell } from '@/components/PublicInfoShell';
import { ScryCard } from '@/components/ScryCard';

export default function MethodologyPage() {
  return (
    <PublicInfoShell
      eyebrow="Evaluation & Reputation"
      title="Transparent Evaluation Methodology"
      lead="Scry separates evidence integrity, reasoning reproducibility, outcome calculation, and multi-dimensional calibration scoring."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">1. Canonical Evidence Hashing</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#526A5D]">
            Every CoinGecko and GeckoTerminal response is normalized, serialized deterministically with sorted keys, hashed via SHA-256, and rolled into a Merkle root stored on Solana Devnet.
          </p>
        </ScryCard>
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">2. Versioned Forecast Evaluators</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#526A5D]">
            Eight schema-driven evaluators handle directional price, relative performance, volatility, liquidity, market events, fundamental theses, risk assessments, and research-only dossiers.
          </p>
        </ScryCard>
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">3. Brier Score &amp; Calibration</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#526A5D]">
            Probabilistic forecasts are scored with Brier score and Expected Calibration Error (ECE) so overconfident 90% calls that resolve at 55% are visibly penalized.
          </p>
        </ScryCard>
        <ScryCard hoverable={false}>
          <h2 className="text-[17px] font-semibold text-[#0D3B22]">4. Statistical Safeguards</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-[#526A5D]">
            Sample sizes and unresolved counts are always shown alongside scores. Deleted failed forecasts are prohibited, and corrections create linked v2 revisions rather than overwriting history.
          </p>
        </ScryCard>
      </div>
    </PublicInfoShell>
  );
}
