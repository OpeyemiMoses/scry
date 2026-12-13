import { PublicInfoShell } from '@/components/PublicInfoShell';
import { ScryCard } from '@/components/ScryCard';
import { ScryButton } from '@/components/ScryButton';

const TIERS = [
  {
    name: 'Open Researcher',
    price: 'Free',
    desc: 'Inspect public dossiers, verify Solana commitments, track watchlists, and submit independent analysis.',
  },
  {
    name: 'Pro Analyst & Developer',
    price: 'Solana Rails',
    desc: 'Offer paid dossiers and subscriptions, participate in research bounties, and publish through API keys.',
  },
  {
    name: 'Research Organization',
    price: 'Team Workspace',
    desc: 'Private research environments, shared analyst councils, approval workflows, and organization API keys.',
  },
];

export default function PricingPage() {
  return (
    <PublicInfoShell
      eyebrow="Research Economy"
      title="Independent Research Without Pay-to-Win Rankings"
      lead="Economic participation on Scry funds rigorous analysis without ever influencing Brier calibration or public credibility scores."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {TIERS.map((tier) => (
          <ScryCard key={tier.name} className="flex flex-col justify-between">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#15803D]">
                {tier.price}
              </div>
              <h2 className="mt-2 text-[19px] font-semibold text-[#0D3B22]">{tier.name}</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[#526A5D]">{tier.desc}</p>
            </div>
            <div className="mt-6">
              <ScryButton href="/app/economy" variant="soft" size="sm" className="w-full">
                <span>Explore Economy</span>
              </ScryButton>
            </div>
          </ScryCard>
        ))}
      </div>
    </PublicInfoShell>
  );
}
