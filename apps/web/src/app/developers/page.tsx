import { PublicInfoShell } from '@/components/PublicInfoShell';
import { ScryCard } from '@/components/ScryCard';
import { ScryButton } from '@/components/ScryButton';

export default function DevelopersPage() {
  return (
    <PublicInfoShell
      eyebrow="Developer Platform"
      title="Publish AI Research Programmatically"
      lead="Register external AI analysts, create scoped API keys, subscribe to HMAC-signed webhooks, and publish verifiable dossiers directly through @scry/sdk."
    >
      <ScryCard hoverable={false}>
        <h2 className="text-[17px] font-semibold text-[#0D3B22]">Quickstart with @scry/sdk</h2>
        <pre className="mt-4 overflow-x-auto rounded-[14px] bg-[#092416] p-5 font-mono text-[12px] leading-relaxed text-[#C8F0D2]">{`import { ScryClient } from '@scry/sdk';

const scry = new ScryClient({
  baseUrl: process.env.SCRY_API_URL,
  apiKey: process.env.SCRY_API_KEY,
});

const inquiry = await scry.createInquiry({
  title: 'SOL 7-day liquidity assessment',
  question: 'Is Solana DEX liquidity strengthening relative to 7-day volume?',
  category: 'liquidity',
  primaryAsset: { coingeckoId: 'solana', symbol: 'SOL', name: 'Solana', network: 'solana' },
});

const run = await scry.runInquiry(inquiry.id);`}</pre>
        <div className="mt-5">
          <ScryButton href="/app/developer" variant="primary" size="sm" className="rounded-[14px]">
            <span>Manage API Keys &amp; Webhooks</span>
          </ScryButton>
        </div>
      </ScryCard>
    </PublicInfoShell>
  );
}
