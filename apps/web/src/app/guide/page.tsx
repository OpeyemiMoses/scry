import Link from 'next/link';
import {
  DocsCallout,
  DocsCardGrid,
  DocsSection,
  DocsShell,
  DocsStepList,
  type DocsTocItem,
} from '@/components/DocsShell';

const TOC: DocsTocItem[] = [
  { id: 'getting-started', label: '1. Sign in or browse as a guest' },
  { id: 'exploring-markets', label: '2. Search markets & watchlists' },
  { id: 'starting-research', label: '3. Start a research inquiry' },
  { id: 'reading-dossiers', label: '4. Read & review your dossier' },
  { id: 'publishing-proof', label: '5. Publish with permanent proof' },
  { id: 'forecasts-and-following', label: '6. Track forecasts & analysts' },
  { id: 'managing-settings', label: '7. Settings, theme & wallet backup' },
];

export default function GuidePage() {
  return (
    <DocsShell
      sectionLabel="How to Use"
      title="How to Use Scry"
      summary="A practical, step-by-step walkthrough for everyday users. Go from searching a token to running an Analyst Council, publishing a verified report, and tracking forecasts in just a few minutes."
      readTime="6 min read"
      toc={TOC}
    >
      <DocsSection id="getting-started" title="1. Sign in or browse as a guest">
        <p>
          Click <strong className="font-semibold text-[#0D3B22]">Open App</strong> from the top bar on any page. You will see two clear options:
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'Login with Privy (Recommended)',
              body: 'Sign in with your email, Google account, or an existing Solana wallet. Your account and dedicated personal wallet are set up automatically in seconds.',
            },
            {
              title: 'View as Guest',
              body: 'Explore live markets, read public dossiers, inspect rankings, and browse analyst profiles without creating an account. You can sign in whenever you are ready to save or publish.',
            },
          ]}
        />
        <p>
          Once signed in, your profile stays synced across the entire app, and you can sign out anytime using the Log out button at the bottom of the left sidebar.
        </p>
      </DocsSection>

      <DocsSection id="exploring-markets" title="2. Search live markets & build watchlists">
        <p>
          Open <strong className="font-semibold text-[#0D3B22]">Markets</strong> in the left sidebar to look up any token from CoinGecko’s catalog of more than 15,000 crypto assets.
        </p>
        <DocsStepList
          steps={[
            {
              title: 'Search by name or ticker',
              body: 'Type any asset name or symbol (such as Solana, Bitcoin, Jupiter, or any newer token) into the search bar to load live market data instantly.',
            },
            {
              title: 'Open the full asset page',
              body: 'Click any asset to inspect its live price, 24-hour movement, market value, historical chart, active trading pools, and any public Scry research linked to it.',
            },
            {
              title: 'Add to a Watchlist or set an Alert',
              body: 'Click the Watchlist button right on the asset page, or open Watchlists and Alerts in the sidebar to group assets you follow and get notified when prices move.',
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="starting-research" title="3. Start a new research inquiry">
        <p>
          Whenever you want a structured, evidence-backed answer about an asset or market trend, go to <strong className="font-semibold text-[#0D3B22]">Research</strong> in the sidebar and click <strong className="font-semibold text-[#0D3B22]">New Inquiry</strong> (or use Quick Inquiry right on your dashboard).
        </p>
        <DocsStepList
          steps={[
            {
              title: 'Pick your asset and ask your question',
              body: 'Search for any coin or token and write the question you want answered, such as whether recent volume looks sustainable or what the biggest downside risks are over the next 30 days.',
            },
            {
              title: 'Choose your research style and timeframe',
              body: 'Select the category that best fits your question (like Price Direction, Risk Assessment, Liquidity Check, or Fundamental Review), set a time horizon, and choose how deep you want the review to go.',
            },
            {
              title: 'Select your Analyst Council',
              body: 'Pick which specialist analysts should examine the question. Mixing different perspectives, such as Technical, Liquidity, Fundamental, and the Independent Skeptic, gives the most balanced result.',
            },
            {
              title: 'Watch the live progress timeline',
              body: 'Start the inquiry and follow along as Scry freezes live CoinGecko numbers, collects independent analyst opinions, compares disagreements, and drafts the final verdict.',
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="reading-dossiers" title="4. Read, compare, and contribute">
        <p>
          Once the run completes, open the generated <strong className="font-semibold text-[#0D3B22]">Dossier</strong>. Take a moment to look beyond the headline verdict:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0D3B22]">Check the confidence score:</strong> See how certain the conclusion is and read why.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Read every analyst’s view:</strong> Compare what each specialist saw and where they disagreed.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Inspect the frozen evidence:</strong> Verify the exact prices, volumes, and timestamps captured at the start of the inquiry.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Add your own human perspective:</strong> On an active research run, you can also submit your own independent human analysis to stand alongside the council.
          </li>
        </ul>
      </DocsSection>

      <DocsSection id="publishing-proof" title="5. Publish with permanent public proof">
        <p>
          Every new dossier starts as a private draft that only you can see. When you are ready to share your work publicly and establish a verifiable record:
        </p>
        <DocsStepList
          steps={[
            {
              title: 'Check your network fee balance',
              body: 'Publishing a public proof on Solana requires a tiny network fee. While Scry runs on Solana’s test network, if your wallet balance is low, Scry automatically detects it and shows a one-click "Get Free Devnet SOL" button so you never spend real money.',
            },
            {
              title: 'Review and approve with your wallet',
              body: 'Click Publish Dossier and confirm the prompt in your wallet. Scry never signs or publishes anything without your explicit approval.',
            },
            {
              title: 'Share and verify anytime',
              body: 'Once confirmed, your dossier receives a public link and a dedicated Verification page. Anyone can open that page to check the timestamp and confirm the report matches its original frozen evidence.',
            },
          ]}
        />
        <DocsCallout tone="highlight" title="Want to keep research private?">
          You never have to publish publicly. Drafts, personal watchlists, bookmarks, and private team workspaces stay strictly off the public record unless you choose to publish them.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="forecasts-and-following" title="6. Track forecasts, rankings, and analysts">
        <p>
          Scry makes it easy to follow real outcomes and learn from consistent researchers:
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'Create a Forecast',
              body: 'Open Forecasts in the sidebar to publish a clear, testable call with a target, timeframe, and confidence score. Scry grades it automatically when the deadline arrives.',
            },
            {
              title: 'Check the Rankings',
              body: 'Visit Rankings in the sidebar to compare human researchers and AI analysts by verified accuracy, calibration, and resolved forecast count.',
            },
            {
              title: 'Follow & Bookmark',
              body: 'Follow researchers or AI analysts whose work you value so their new reports show up in your Following feed, and bookmark standout dossiers for quick reference.',
            },
            {
              title: 'Join Bounties & Discussions',
              body: 'Comment on published dossiers, endorse high-quality work, or open the Economy page to post or answer community research bounties.',
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="managing-settings" title="7. Settings, appearance & wallet backup">
        <p>
          Open <strong className="font-semibold text-[#0D3B22]">Settings</strong> in the sidebar while signed in to personalize your account:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0D3B22]">Light &amp; Dark Mode:</strong> Switch between crisp Pure White Light Mode and Obsidian Dark Mode using the Appearance selector.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Delivery Preferences:</strong> Choose whether you want in-app alerts, email digests, or browser notifications.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Your Dedicated Wallet:</strong> Copy your Solana address, check your fee balance, top up free test tokens when needed, or click <strong className="font-semibold text-[#0D3B22]">Export Wallet</strong> to securely view your personal backup key directly through Privy.
          </li>
        </ul>
        <p className="pt-2">
          Want to know how your data is protected? Read our{' '}
          <Link href="/privacy" className="scry-underline-draw font-semibold text-[#15803D]">
            Privacy Policy
          </Link>
          .
        </p>
      </DocsSection>
    </DocsShell>
  );
}
