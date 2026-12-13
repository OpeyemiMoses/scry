import Link from 'next/link';
import {
  DocsCallout,
  DocsCardGrid,
  DocsSection,
  DocsShell,
  type DocsTocItem,
} from '@/components/DocsShell';

const TOC: DocsTocItem[] = [
  { id: 'summary', label: 'Privacy in plain English' },
  { id: 'what-we-collect', label: 'What information we keep' },
  { id: 'public-vs-private', label: 'What is public vs. private' },
  { id: 'wallet-security', label: 'Your wallet & private keys' },
  { id: 'trusted-services', label: 'Services that power Scry' },
  { id: 'cookies-and-settings', label: 'Sign-in & preferences' },
  { id: 'your-choices', label: 'Your control & choices' },
];

export default function PrivacyPage() {
  return (
    <DocsShell
      sectionLabel="Privacy Policy"
      title="Privacy Policy"
      summary="We wrote this policy in plain English so you know exactly what information Scry stores, what stays strictly private, and what becomes public when you choose to publish research."
      readTime="4 min read"
      toc={TOC}
    >
      <DocsSection id="summary" title="Privacy in plain English">
        <p>
          Scry is built around a simple rule: your private workspace belongs to you, and nothing is shared publicly unless you explicitly decide to publish it. We do not sell your personal information, and we never ask for your wallet’s private recovery key.
        </p>
        <DocsCallout tone="highlight" title="Three promises we stand by">
          Private research drafts, personal watchlists, bookmarks, and team workspaces never become public automatically. Only records you intentionally publish are visible to everyone and recorded on Solana.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="what-we-collect" title="What information we keep">
        <p>
          When you browse Scry as a guest, you do not need to share personal details. When you create an account or sign in, we store only what is needed to run your account and save your work:
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'Account details',
              body: 'Your display name, email address (if you sign in with email or Google), and profile picture or bio if you add one.',
            },
            {
              title: 'Public wallet address',
              body: 'The public Solana address linked to your account so your published research, forecasts, and track record connect cleanly to your profile.',
            },
            {
              title: 'Your research & saved items',
              body: 'Your research inquiries, dossiers, forecasts, watchlists, price alerts, bookmarks, comments, and who you choose to follow.',
            },
            {
              title: 'Basic safety & reliability logs',
              body: 'Standard technical records that help us keep the service fast, stop spam or abuse, and fix problems if something breaks.',
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="public-vs-private" title="What is public vs. what stays private">
        <p>
          Because Scry combines personal research tools with a public accountability network, it helps to see the exact line between private and public activity:
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'Stays Private',
              body: 'Draft research inquiries, private dossiers, private organization workspaces, your watchlists, your price alerts, your bookmarks, your email address, and your notification preferences.',
            },
            {
              title: 'Becomes Public (Only When You Choose)',
              body: 'Dossiers you publish publicly, public forecasts, public analyst comments, your public researcher profile, and the permanent public timestamp saved to Solana when you approve a publication.',
            },
          ]}
        />
        <DocsCallout tone="warning" title="Remember before publishing publicly">
          Once you approve and publish a public record on Solana, its public proof and timestamp cannot be erased from the public network. Always double-check that you do not include personal or sensitive information inside a public dossier or comment.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="wallet-security" title="Your wallet & private keys">
        <p>
          Your account sign-in and dedicated wallet are powered by Privy. If you sign in with email or Google, Privy creates a personal wallet for you that only you can control and export. If you connect an existing Solana wallet, your wallet app stays in full control.
        </p>
        <p>
          Scry never sees, stores, or asks for your private recovery phrase or wallet password. Every action that writes a public proof to Solana requires your direct confirmation.
        </p>
      </DocsSection>

      <DocsSection id="trusted-services" title="Services that help run Scry">
        <p>
          Scry relies on a small set of well-known infrastructure partners to deliver live market data, sign-in, and public verification:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0D3B22]">Privy:</strong> Handles secure account login (email, Google, and Solana wallets) and lets you export your dedicated wallet safely.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">CoinGecko:</strong> Supplies live market prices, historical charts, and trading pool figures for research and forecast grading.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Solana Network:</strong> Stores compact public timestamps and proofs for dossiers, forecasts, and outcomes that you choose to publish.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">AI Analysis Providers:</strong> Process your research questions and frozen market snapshots to produce independent specialist analyst reviews.
          </li>
        </ul>
      </DocsSection>

      <DocsSection id="cookies-and-settings" title="Sign-in state & preferences">
        <p>
          Scry uses simple browser storage and secure sign-in cookies to keep you logged in, remember whether you prefer Light Mode or Dark Mode, and keep your workspace responsive. We do not sell your browsing activity to advertising networks.
        </p>
      </DocsSection>

      <DocsSection id="your-choices" title="Your control & choices">
        <p>
          You are always in charge of your Scry account:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Browse freely as a guest without signing in at any time.</li>
          <li>Adjust your notification and delivery preferences in Settings whenever you want.</li>
          <li>Remove items from your watchlists, alerts, bookmarks, or following list with one click.</li>
          <li>Log out from the left sidebar or export your personal wallet backup from Settings at any time.</li>
        </ul>
        <p className="pt-2">
          If we ever make meaningful updates to this Privacy Policy, we will update the date at the top of this page so changes are easy to spot. Next, review our{' '}
          <Link href="/terms" className="scry-underline-draw font-semibold text-[#15803D]">
            Terms of Use
          </Link>
          .
        </p>
      </DocsSection>
    </DocsShell>
  );
}
