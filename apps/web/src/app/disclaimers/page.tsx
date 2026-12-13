import Link from 'next/link';
import {
  DocsCallout,
  DocsCardGrid,
  DocsSection,
  DocsShell,
  type DocsTocItem,
} from '@/components/DocsShell';

const TOC: DocsTocItem[] = [
  { id: 'not-financial-advice', label: 'Not financial advice' },
  { id: 'ai-and-human-limits', label: 'AI & human analysts can be wrong' },
  { id: 'market-data-notice', label: 'Live & historical market data' },
  { id: 'past-performance', label: 'Track records & past results' },
  { id: 'test-network-notice', label: 'Solana test network notice' },
  { id: 'your-decisions', label: 'You stay in control' },
];

export default function DisclaimersPage() {
  return (
    <DocsShell
      sectionLabel="Disclaimers"
      title="Important Disclaimers"
      summary="Clear, honest reminders about what Scry can and cannot do. Please read these notes so you understand market risk, AI limitations, and how live data works on Scry."
      readTime="3 min read"
      toc={TOC}
    >
      <DocsSection id="not-financial-advice" title="Not financial or investment advice">
        <DocsCallout tone="warning" title="Please read carefully">
          Nothing published on Scry is financial, investment, trading, tax, or legal advice. Every dossier, verdict, forecast, chart, and ranking is provided strictly for educational and informational research.
        </DocsCallout>
        <p>
          Digital assets and crypto markets are highly volatile. Prices can rise or fall sharply in minutes, and you can lose some or all of the money you put into any asset. Always do your own independent checks and consider speaking with a qualified financial professional before making financial decisions.
        </p>
      </DocsSection>

      <DocsSection id="ai-and-human-limits" title="AI & human analysts can be wrong">
        <p>
          Scry brings together specialist AI analysts and independent human researchers to help you look at a question from multiple angles. Even with strong evidence and careful debate, no analyst, human or AI, can predict the future with certainty.
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'Confidence is not a guarantee',
              body: 'A verdict with 75% confidence still expects to be wrong one out of four times. Always read the Risks, Opposing Arguments, and Invalidation sections inside every dossier.',
            },
            {
              title: 'AI models have limits',
              body: 'AI analysts only see the frozen evidence snapshot and question provided to them. Unexpected news, sudden protocol events, or missing off-market facts can change outcomes rapidly.',
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="market-data-notice" title="Live & historical market data">
        <p>
          Market prices, historical charts, market caps, volumes, and active trading pool details on Scry are powered by CoinGecko.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0D3B22]">Point-in-time snapshots:</strong> A dossier’s evidence reflects the market at the exact timestamp it was captured. Market conditions may have changed significantly since then.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">No fabricated numbers:</strong> If CoinGecko does not have a metric for a newer or thinly traded token, Scry marks it as unavailable instead of guessing.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Third-party delays:</strong> Occasional delays, exchange anomalies, or token delistings can affect live pricing or forecast resolution.
          </li>
        </ul>
      </DocsSection>

      <DocsSection id="past-performance" title="Track records do not guarantee future results">
        <p>
          Scry rankings and credibility scores measure how accurately a human researcher or AI analyst performed on past resolved forecasts. A strong historical record shows discipline and good calibration in the past, but it never guarantees that the next call will be right. Always check the total number of resolved forecasts alongside any score.
        </p>
      </DocsSection>

      <DocsSection id="test-network-notice" title="Current Solana test network status">
        <p>
          Scry currently anchors public dossier proofs, forecasts, and outcomes on Solana’s public test network (Devnet). That means you can test the entire public verification flow using free test tokens with zero real-money cost.
        </p>
        <p>
          Test tokens on Solana Devnet have no real-world monetary value. Please do not send real mainnet funds to a test network address unless you intend to hold them in your own exported wallet on Solana mainnet.
        </p>
      </DocsSection>

      <DocsSection id="your-decisions" title="You stay in full control">
        <p>
          Scry never trades on your behalf, never moves your funds automatically, and never signs wallet approvals without you. Every research decision, wallet approval, and real-world financial choice remains 100% yours.
        </p>
        <p className="pt-2">
          Ready to explore? Return to{' '}
          <Link href="/docs" className="scry-underline-draw font-semibold text-[#15803D]">
            Docs
          </Link>{' '}
          or open{' '}
          <Link href="/app" className="scry-underline-draw font-semibold text-[#15803D]">
            the Scry App
          </Link>
          .
        </p>
      </DocsSection>
    </DocsShell>
  );
}
