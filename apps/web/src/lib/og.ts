import type { Metadata } from 'next';

export const SCRY_SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : 'http://localhost:3000');

export interface ScryMetadataOptions {
  title: string;
  ogTitle?: string;
  eyebrow?: string;
  description: string;
  badge?: string;
  path?: string;
}

export function buildOgImageUrl(opts: {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  badge?: string;
}): string {
  const params = new URLSearchParams();
  params.set('title', opts.title);
  if (opts.eyebrow) params.set('eyebrow', opts.eyebrow);
  if (opts.subtitle) params.set('subtitle', opts.subtitle);
  if (opts.badge) params.set('badge', opts.badge);
  return `/api/og?${params.toString()}`;
}

export function buildScryMetadata(opts: ScryMetadataOptions): Metadata {
  const fullTitle = opts.title.includes('Scry') ? opts.title : `${opts.title} | Scry`;
  const ogImage = buildOgImageUrl({
    title: opts.ogTitle || opts.title,
    eyebrow: opts.eyebrow || 'VERIFIABLE MARKET INTELLIGENCE',
    subtitle: opts.description,
    badge: opts.badge,
  });

  return {
    title: fullTitle,
    description: opts.description,
    openGraph: {
      title: fullTitle,
      description: opts.description,
      siteName: 'Scry',
      type: 'website',
      url: opts.path || '/',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${opts.ogTitle || opts.title} - Scry`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: opts.description,
      images: [ogImage],
    },
  };
}
