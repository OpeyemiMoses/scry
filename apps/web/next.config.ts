import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@scry/ui'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'coin-images.coingecko.com' },
      { protocol: 'https', hostname: 'assets.coingecko.com' },
    ],
  },
};

export default nextConfig;
