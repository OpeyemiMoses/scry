'use client';

import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { clientApiFetch } from '@/lib/client-api';
import { formatUsd } from '@/lib/api';
import { CoinGeckoAttribution } from '@/components/CoinGeckoAttribution';

interface PricePoint {
  ts: number;
  label: string;
  price: number;
}

const TIMEFRAMES = [
  { label: '1D', days: '1' },
  { label: '7D', days: '7' },
  { label: '30D', days: '30' },
  { label: '90D', days: '90' },
];

export function MarketChart({
  assetId,
  assetName,
  initialDays = '7',
}: {
  assetId: string;
  assetName: string;
  initialDays?: string;
}) {
  const [days, setDays] = useState(initialDays);
  const [points, setPoints] = useState<PricePoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrievedAt, setRetrievedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    clientApiFetch<{ prices?: Array<[number, number]> }>(
      `/api/v1/markets/assets/${encodeURIComponent(assetId)}/history?days=${days}`
    ).then((res) => {
      if (!active) return;
      if (!res.ok || !res.data?.prices) {
        setError(res.error?.message || 'Historical chart data unavailable.');
        setPoints([]);
      } else {
        const mapped = res.data.prices.map(([ts, price]) => {
          const d = new Date(ts);
          const label =
            days === '1'
              ? d.toUTCString().slice(17, 22)
              : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          return { ts, label, price };
        });
        setPoints(mapped);
        setRetrievedAt((res.meta?.retrievalTimestamp as string) || new Date().toISOString());
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [assetId, days]);

  const firstPrice = points[0]?.price ?? 0;
  const lastPrice = points[points.length - 1]?.price ?? 0;
  const positive = lastPrice >= firstPrice;
  const strokeColor = positive ? '#16A34A' : '#D66C68';

  return (
    <div className="rounded-[20px] border border-[#D6E4DA] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.11em] text-[#5A7063]">
            Historical Market Trajectory
          </div>
          <div className="mt-0.5 text-[16px] font-semibold text-[#0D3B22]">
            {assetName} (USD)
          </div>
        </div>
        <div className="flex items-center gap-1 rounded-[12px] bg-[#F5F9F5] p-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.days}
              type="button"
              onClick={() => setDays(tf.days)}
              className={`rounded-[9px] px-3 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                days === tf.days
                  ? 'bg-[#0D3B22] text-white'
                  : 'text-[#5A7063] hover:text-[#0D3B22]'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[260px] w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center rounded-[14px] bg-[#F5F9F5] font-mono text-[12px] text-[#5A7063]">
            Fetching live CoinGecko history...
          </div>
        ) : error || points.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-[14px] bg-[#F5F9F5] px-4 text-center text-[13px] text-[#5A7063]">
            {error || 'No historical observations returned for this horizon.'}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="scryChartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#EAF2EC" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#5A7063', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={34}
              />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fill: '#5A7063', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={66}
                tickFormatter={(v) => formatUsd(Number(v))}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#D6E4DA',
                  borderRadius: '14px',
                  fontSize: '12px',
                }}
                formatter={(value) => [formatUsd(Number(value)), 'Price']}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke={strokeColor}
                strokeWidth={2.2}
                fill="url(#scryChartFill)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF4EF] pt-3">
        <CoinGeckoAttribution />
        {retrievedAt && (
          <span className="font-mono text-[10px] text-[#7B9285]">
            Snapshot {new Date(retrievedAt).toUTCString().slice(17, 25)} UTC
          </span>
        )}
      </div>
    </div>
  );
}
