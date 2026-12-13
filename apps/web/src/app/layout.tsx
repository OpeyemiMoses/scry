import type { Metadata } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import { ScryProviders } from '@/components/providers/ScryProviders';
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
  title: 'Scry | See Beyond the Signal',
  description:
    'Verifiable market intelligence network combining independent analysts, live CoinGecko evidence, and cryptographic Solana commitments.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable}`}
    >
      <body className="min-h-screen bg-white text-[#16281E] antialiased selection:bg-[#4CD63C]/30 selection:text-[#0D3B22]">
        <ScryProviders>{children}</ScryProviders>
      </body>
    </html>
  );
}
