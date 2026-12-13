import { PublicInfoShell } from '@/components/PublicInfoShell';
import { ScryCard } from '@/components/ScryCard';

export default function PrivacyPage() {
  return (
    <PublicInfoShell
      eyebrow="Legal"
      title="Privacy Policy"
      lead="Private workspace research remains strictly offchain and access-controlled. Only explicitly published commitments are anchored publicly on Solana."
    >
      <ScryCard hoverable={false} className="space-y-4 text-[14px] leading-relaxed text-[#4A6456]">
        <p>1. Private research inquiries and organization workspaces are never written to public Solana accounts unless explicitly marked public and approved by the author.</p>
        <p>2. Session tokens and API keys are stored strictly as SHA-256 hashes server-side.</p>
        <p>3. Market data attribution and evidence snapshots respect CoinGecko and GeckoTerminal provider terms.</p>
      </ScryCard>
    </PublicInfoShell>
  );
}
