'use client';

import { useState } from 'react';

const KNOWN_ASSET_IMAGES: Record<string, string> = {
  solana: 'https://coin-images.coingecko.com/coins/images/4128/large/solana.png',
  sol: 'https://coin-images.coingecko.com/coins/images/4128/large/solana.png',
  bitcoin: 'https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png',
  btc: 'https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png',
  ethereum: 'https://coin-images.coingecko.com/coins/images/279/large/ethereum.png',
  eth: 'https://coin-images.coingecko.com/coins/images/279/large/ethereum.png',
  'jupiter-exchange-solana': 'https://coin-images.coingecko.com/coins/images/34188/large/jup.png',
  jup: 'https://coin-images.coingecko.com/coins/images/34188/large/jup.png',
  bonk: 'https://coin-images.coingecko.com/coins/images/28600/large/bonk.jpg',
  raydium: 'https://coin-images.coingecko.com/coins/images/13928/large/PSigc4ie_400x400.jpg',
  ray: 'https://coin-images.coingecko.com/coins/images/13928/large/PSigc4ie_400x400.jpg',
  usdc: 'https://coin-images.coingecko.com/coins/images/6319/large/usdc.png',
  'usd-coin': 'https://coin-images.coingecko.com/coins/images/6319/large/usdc.png',
  tether: 'https://coin-images.coingecko.com/coins/images/325/large/Tether.png',
  usdt: 'https://coin-images.coingecko.com/coins/images/325/large/Tether.png',
};

export function resolveAssetImage(
  image?: string | null,
  idOrSymbol?: string | null
): string | null {
  if (image && image.startsWith('http')) return image;
  const key = (idOrSymbol || '').toLowerCase().trim();
  return KNOWN_ASSET_IMAGES[key] || null;
}

export function AssetAvatar({
  src,
  id,
  symbol,
  name,
  size = 40,
  className = '',
}: {
  src?: string | null;
  id?: string | null;
  symbol?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveAssetImage(src, id || symbol);

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={name || symbol || 'Asset icon'}
        width={size}
        height={size}
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className={`shrink-0 rounded-full border border-[#E6EAE7] bg-white object-cover shadow-[0_2px_8px_rgba(13,59,34,0.06)] ${className}`}
      />
    );
  }

  return (
    <span
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#0D3B22] font-mono text-[11px] font-bold uppercase text-[#69E64C] ${className}`}
    >
      {(symbol || name || 'AS').slice(0, 3)}
    </span>
  );
}
