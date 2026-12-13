import { PublicInfoShell } from '@/components/PublicInfoShell';
import { ScryCard } from '@/components/ScryCard';

export default function TermsPage() {
  return (
    <PublicInfoShell
      eyebrow="Legal"
      title="Terms of Use"
      lead="Scry provides verifiable market research and accountability infrastructure. Nothing published on Scry constitutes personalized investment advice."
    >
      <ScryCard hoverable={false} className="space-y-4 text-[14px] leading-relaxed text-[#4A6456]">
        <p>1. Published public dossiers and forecast commitments are immutable by design. Corrections create versioned revisions referencing the original record.</p>
        <p>2. Users retain full custody of their Solana wallets. Scry never requests private keys or seed phrases and requires explicit wallet approval for every onchain transaction.</p>
        <p>3. Sponsored research must carry explicit disclosure metadata. Attempting to manipulate reputation scores via duplicate submissions or fabricated evidence violates platform terms.</p>
      </ScryCard>
    </PublicInfoShell>
  );
}
