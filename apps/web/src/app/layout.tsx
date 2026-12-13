import type { Metadata } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import { ScryProviders } from '@/components/providers/ScryProviders';
import { buildScryMetadata, SCRY_SITE_URL } from '@/lib/og';
import './globals.css';

const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  display: 'swap',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-instrument-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SCRY_SITE_URL),
  ...buildScryMetadata({
    title: 'Scry | See Beyond the Signal',
    ogTitle: 'See Beyond the Signal.',
    eyebrow: 'VERIFIABLE MARKET INTELLIGENCE',
    description:
      'Independent analyst councils, frozen CoinGecko market evidence, and permanent public verification on Solana.',
    path: '/',
  }),
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('scry_theme');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-white text-[#122119] antialiased selection:bg-[#4CD63C]/30 selection:text-[#0D3B22]">
        <ScryProviders>{children}</ScryProviders>
      </body>
    </html>
  );
}
