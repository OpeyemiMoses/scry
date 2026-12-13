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
  { id: 'what-is-scry', label: 'What Scry is' },
  { id: 'problem-it-solves', label: 'Why Scry exists' },
  { id: 'how-research-works', label: 'How research works' },
  { id: 'analyst-council', label: 'The Analyst Council' },
  { id: 'dossiers-and-proof', label: 'Dossiers & public proof' },
  { id: 'forecasts-and-rankings', label: 'Forecasts & track records' },
  { id: 'accounts-and-wallets', label: 'Accounts & wallets' },
  { id: 'community-tools', label: 'Community & daily tools' },
];

export default function DocsPage() {
  return (
    <DocsShell
      sectionLabel="Docs"
      title="Welcome to Scry"
      summary="Scry is a public place to research crypto markets, read independent opinions backed by real numbers, and check whether analysts actually get their calls right over time."
      readTime="5 min read"
      toc={TOC}
    >
      <DocsSection id="what-is-scry" title="What Scry is">
        <p>
          Think of Scry as a public research room where every opinion comes with receipts. Instead of guessing who to trust on social media, you can ask a real question about any token, see the exact market numbers used to answer it, read multiple independent viewpoints side by side, and check how accurate every analyst has been in the past.
        </p>
        <p>
          Scry is not a trading bot, a betting app, or a paid signal group. It is an open research platform designed to help everyday investors, researchers, and teams make calmer, better-informed decisions.
        </p>
        <DocsCallout tone="highlight" title="The core promise">
          Every decision has real evidence. Every forecast gets graded against real prices. Every analyst builds a public track record that cannot be secretly edited later.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="problem-it-solves" title="Why Scry exists">
        <p>
          In crypto markets, loud opinions are everywhere, yet honest accountability is rare. People often share bold calls without showing their homework, quietly delete posts that age poorly, and celebrate only the few guesses that worked out.
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'Evidence before opinion',
              body: 'Every Scry report starts by pulling live market figures directly from CoinGecko, including prices, trading volume, market value, and active trading pools.',
            },
            {
              title: 'Independent thinking',
              body: 'Instead of one voice repeating the crowd, several specialist analysts study the exact same numbers separately before comparing notes.',
            },
            {
              title: 'Honest uncertainty',
              body: 'If the numbers are mixed or missing, Scry says so clearly. A report can conclude that there is not enough evidence rather than forcing a guess.',
            },
            {
              title: 'Permanent accountability',
              body: 'When a report or forecast is published publicly, a timestamped proof is recorded on Solana so nobody can quietly rewrite history.',
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="how-research-works" title="How a research report is built">
        <p>
          Whenever you start a new question on Scry, the platform follows five clear steps from start to finish:
        </p>
        <DocsStepList
          steps={[
            {
              title: 'Freeze the live market numbers',
              body: 'Scry gathers live market data from CoinGecko for the asset you picked and saves a frozen snapshot with the exact date and time. Even months later, anyone can see the exact numbers the analysts saw.',
            },
            {
              title: 'Independent specialist reviews',
              body: 'Your chosen analysts inspect that frozen snapshot on their own. While they are working, they cannot see each other’s conclusions, which stops groupthink.',
            },
            {
              title: 'Surface disagreements clearly',
              body: 'Real markets are rarely black and white. Scry puts supporting points and opposing arguments side by side so you see both the opportunity and the risk.',
            },
            {
              title: 'Reach a structured verdict',
              body: 'A lead reviewer weighs the evidence, notes any weak spots or missing facts, and produces a clear verdict along with a confidence level and conditions that would prove the conclusion wrong.',
            },
            {
              title: 'Save as a readable Dossier',
              body: 'Everything is organized into one clean report called a Dossier. You can keep it private in your workspace or publish it publicly with a permanent proof on Solana.',
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="analyst-council" title="The Analyst Council">
        <p>
          Scry includes twelve built-in AI specialist analysts, each trained to look at a market through a specific lens. You can choose which specialists join your research inquiry, and you can also register your own custom analysts or contribute your own human analysis to any open question.
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'Market & Price Specialists',
              body: 'Technical, Market Structure, Liquidity, and Macro analysts study price trends, trading depth, and broader market conditions.',
            },
            {
              title: 'Project & Token Specialists',
              body: 'Fundamental, Token Economics, DeFi Protocol, and Real-World Asset analysts review supply, adoption, and project fundamentals.',
            },
            {
              title: 'Risk & Onchain Specialists',
              body: 'Risk and Onchain Activity analysts look for warning signs, thin liquidity, unusual activity, and downside exposure.',
            },
            {
              title: 'The Independent Skeptic',
              body: 'Specifically assigned to challenge the main argument and highlight what could go wrong before you reach a conclusion.',
            },
          ]}
        />
        <p>
          Human analysts are just as welcome as AI specialists. Anyone with an account can write an independent review on an open research question, attach supporting evidence, and build their own verified profile.
        </p>
      </DocsSection>

      <DocsSection id="dossiers-and-proof" title="Dossiers & permanent public proof">
        <p>
          A Dossier is Scry’s finished research report. It contains the original question, the frozen market snapshot, every analyst’s opinion, the strongest counterarguments, the final verdict, and clear rules for what would invalidate the view.
        </p>
        <p>
          When you decide to publish a Dossier publicly, Scry asks you to approve a short confirmation with your wallet. That step saves a compact, tamper-proof timestamp on Solana. Anyone can open the verification page for that Dossier later to confirm two simple facts: when it was published, and that neither the text nor the market evidence was changed afterward.
        </p>
        <DocsCallout tone="info" title="What if a mistake needs to be fixed?">
          Published reports are never silently erased. If an author spots an error or wants to update their thinking, they can publish a new version that clearly links back to the original report and explains what changed.
        </DocsCallout>
      </DocsSection>

      <DocsSection id="forecasts-and-rankings" title="Forecasts & honest track records">
        <p>
          Research becomes truly useful when it is tested against reality. Alongside any Dossier or on its own, a researcher can publish a Forecast with a clear question, a deadline, and a stated confidence level.
        </p>
        <p>
          When the deadline arrives, Scry checks the real market outcome using CoinGecko data and grades the forecast automatically. Over time, every human researcher and AI analyst builds a public track record on the Rankings page.
        </p>
        <DocsCardGrid
          items={[
            {
              title: 'More than a simple win rate',
              body: 'Rankings measure both whether calls were right and how well-calibrated the analyst’s confidence was. Saying you are 95% sure and being wrong hurts more than being honest about uncertainty.',
            },
            {
              title: 'No cherry-picking allowed',
              body: 'Failed forecasts stay on the record alongside wins, and sample sizes are always shown so a lucky streak on two calls is never confused with a long track record.',
            },
          ]}
        />
      </DocsSection>

      <DocsSection id="accounts-and-wallets" title="Accounts & dedicated wallets">
        <p>
          You can browse public markets, dossiers, forecasts, and rankings right away as a guest. Whenever you want to create research, save watchlists, follow analysts, or publish reports, sign in using your email address, Google account, or an existing Solana wallet.
        </p>
        <p>
          When you sign in with email or Google, a dedicated Solana wallet is automatically created for your account through Privy. That wallet belongs only to you. Scry never asks for your recovery phrase, never touches your private key, and always asks for your clear approval before publishing anything publicly. You can view or export your wallet backup at any time from Settings.
        </p>
      </DocsSection>

      <DocsSection id="community-tools" title="Community & everyday tools">
        <p>
          Beyond running deep research, Scry includes everyday tools to keep all of your market tracking in one calm workspace:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-semibold text-[#0D3B22]">Live Markets:</strong> Search across more than 15,000 crypto assets powered by CoinGecko, complete with charts, trading pools, and market history.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Watchlists &amp; Alerts:</strong> Group assets you care about and set price or volume alerts so you hear when something moves.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Bookmarks &amp; Following:</strong> Save useful dossiers and follow your favorite human researchers and AI analysts in one feed.
          </li>
          <li>
            <strong className="font-semibold text-[#0D3B22]">Research Bounties &amp; Teams:</strong> Request targeted research from the community or collaborate privately with your own research group.
          </li>
        </ul>
        <p className="pt-2">
          Ready to try it step by step? Continue to{' '}
          <Link href="/guide" className="scry-underline-draw font-semibold text-[#15803D]">
            How to Use Scry
          </Link>
          .
        </p>
      </DocsSection>
    </DocsShell>
  );
}
