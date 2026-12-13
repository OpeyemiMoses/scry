import Link from 'next/link';
import {
  DocsCallout,
  DocsCardGrid,
  DocsSection,
  DocsShell,
  type DocsTocItem,
} from '@/components/DocsShell';

const TOC: DocsTocItem[] = [
  { id: 'using-scry', label: 'Using Scry fairly' },
  { id: 'your-account', label: 'Your account & wallet' },
  { id: 'published-records', label: 'Published records & revisions' },
  { id: 'honest-reputation', label: 'Keeping track records honest' },
  { id: 'community-conduct', label: 'Community & content rules' },
  { id: 'research-ownership', label: 'Who owns your research' },
  { id: 'service-availability', label: 'Changes & availability' },
];

export default function TermsPage() {
  return (
    <DocsShell
      sectionLabel="Terms of Use"
      title="Terms of Use"
      summary="Simple, straightforward rules for using Scry. By exploring or publishing on Scry, you agree to keep research honest, respect permanent public records, and stay responsible for your own account and decisions."
      readTime="4 min read"
      toc={TOC}
    >
      <DocsSection id="using-scry" title="Using Scry fairly">
        <p>
          Scry is an open platform for researching crypto markets, comparing independent analysis, and building verifiable track records. You are welcome to use Scry for personal research, public analysis, or team study as long as you follow these basic rules and the laws that apply where you live.
        </p>
        <DocsCallout tone="warning" title="Scry is a research tool, not financial advice">
          Everything you read or create on Scry is for research and information only. Nothing on Scry is personalized financial, investment, tax, or legal advice. Please also read our full{' '}
          <Link href="/disclaimers" className="underline font-semibold">
            Disclaimers
          </Link>{' '}
          before acting on any market information.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="your-account" title="Your account & wallet responsibility">
        <p>
          When you sign in to Scry with email, Google, or a Solana wallet, you are responsible for keeping your login method and any exported wallet backup safe.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Never share your exported wallet recovery key with anyone, including anyone claiming to represent Scry.</li>
          <li>Scry will never message you asking for your password, recovery phrase, or funds.</li>
          <li>Always review wallet approval prompts carefully before confirming a public publication or bounty action.</li>
        </ul>
      </DocsSection>

      <DocsSection id="published-records" title="Published records cannot be quietly rewritten">
        <p>
          The entire purpose of Scry is to make market research accountable. Because of that, public dossiers and published forecasts work differently from ordinary social media posts:
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'Permanent public timestamps',
              body: 'Once you publish a dossier or forecast publicly and approve it with your wallet, its original timestamp and evidence record remain intact.',
            },
            {
              title: 'Clear version history',
              body: 'If you realize you made a mistake or your view changes, you can publish a new version linked to the original so readers see the honest timeline.',
            },
          ]}
        />
        <p>
          Failed or expired forecasts stay part of your public track record. You cannot delete unfavorable public forecasts to make your accuracy look artificially higher.
        </p>
      </DocsSection>

      <DocsSection id="honest-reputation" title="Keeping rankings & bounties honest">
        <p>
          To keep Scry trustworthy for everyone, the following actions are not allowed:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Submitting duplicate forecasts or fake accounts to inflate your ranking or credibility score.</li>
          <li>Fabricating market data, screenshots, or evidence references inside a dossier or comment.</li>
          <li>Publishing paid promotions or sponsored research without clearly disclosing that it is sponsored.</li>
          <li>Using research bounties to pay analysts for a specific positive or negative verdict rather than honest investigation.</li>
        </ul>
        <p>
          If an account breaks these rules, we may flag or remove disputed content from public discovery, pause rankings eligibility, or restrict the account to protect the community.
        </p>
      </DocsSection>

      <DocsSection id="community-conduct" title="Community & respectful discussion">
        <p>
          Disagreeing about markets is encouraged on Scry, because healthy debate makes research stronger. Challenge ideas and evidence directly, not people. Harassment, impersonation, scams, malicious links, or spam comments are not permitted and may be removed.
        </p>
      </DocsSection>

      <DocsSection id="research-ownership" title="Who owns the research you write">
        <p>
          You keep ownership of the original research questions, written commentary, and human analyses you create on Scry. When you choose to publish a dossier, forecast, or comment publicly, you give Scry permission to display, verify, archive, and share that public record so other users can read and verify it.
        </p>
        <p>
          Live market figures and charts displayed inside Scry come from CoinGecko and remain subject to CoinGecko’s attribution and data usage rules.
        </p>
      </DocsSection>

      <DocsSection id="service-availability" title="Service updates & availability">
        <p>
          Scry is provided as-is while we continue to improve features, analyst models, and market coverage. Occasionally, third-party data providers or blockchain networks may slow down or experience brief outages outside our control. We will always display clear warnings rather than guessing or showing fake numbers when a live source is unavailable.
        </p>
        <p className="pt-2">
          Be sure to read our{' '}
          <Link href="/disclaimers" className="scry-underline-draw font-semibold text-[#15803D]">
            Disclaimers
          </Link>{' '}
          next for important risk and market-data notices.
        </p>
      </DocsSection>
    </DocsShell>
  );
}
