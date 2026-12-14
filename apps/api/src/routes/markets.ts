import type { FastifyInstance } from 'fastify';
import { ValidationError } from '@scry/shared';
import { CoinGeckoService } from '@scry/market-data';
import { getDb, desc, eq, dossiers } from '@scry/database';
import { attachDossierEngagementCounts } from '../lib/dossier-counts.js';

export async function registerMarketRoutes(app: FastifyInstance, cg: CoinGeckoService) {
  const db = getDb();

  app.get('/api/v1/markets/search', async (req) => {
    const q = String((req.query as { q?: string }).q || '').trim();
    if (!q) throw new ValidationError('Query parameter q is required');
    const res = await cg.search(q);
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/assets', async (req) => {
    const query = req.query as { page?: string; per_page?: string; category?: string; ids?: string; order?: string };
    const res = await cg.getCoinsMarkets({
      page: Number(query.page || 1),
      per_page: Math.min(Number(query.per_page || 50), 100),
      category: query.category,
      ids: query.ids,
      order: query.order || 'market_cap_desc',
    });
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/assets/:id', async (req) => {
    const { id } = req.params as { id: string };
    const res = await cg.getCoinDetail(id);
    return { ok: true, data: res.data, meta: { source: res.source, sourceTimestamp: res.sourceTimestamp, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/assets/:id/history', async (req) => {
    const { id } = req.params as { id: string };
    const q = req.query as { days?: string; mode?: string; from?: string; to?: string };
    if (q.from && q.to) {
      const res = await cg.getCoinOhlcRange(id, Number(q.from), Number(q.to), 'daily');
      return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
    }
    if (q.mode === 'ohlc') {
      const days = ([1, 7, 14, 30, 90, 180, 365].includes(Number(q.days)) ? Number(q.days) : 7) as 1 | 7 | 14 | 30 | 90 | 180 | 365;
      const res = await cg.getCoinOhlc(id, days);
      return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
    }
    const res = await cg.getCoinMarketChart(id, q.days || 30);
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/assets/:id/markets', async (req) => {
    const { id } = req.params as { id: string };
    const page = Number((req.query as { page?: string }).page || 1);
    const res = await cg.getCoinTickers(id, page);
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/assets/:id/research', async (req) => {
    const { id } = req.params as { id: string };
    const allPublished = await db
      .select()
      .from(dossiers)
      .where(eq(dossiers.visibility, 'public'))
      .orderBy(desc(dossiers.createdAt))
      .limit(100);
    const matching = allPublished.filter((d) =>
      d.assets.some(
        (a) =>
          String(a.coingeckoId || '').toLowerCase() === id.toLowerCase() ||
          String(a.symbol || '').toLowerCase() === id.toLowerCase() ||
          String(a.contractAddress || '').toLowerCase() === id.toLowerCase()
      )
    );
    return { ok: true, data: await attachDossierEngagementCounts(matching) };
  });

  app.get('/api/v1/markets/pools', async (req) => {
    const q = req.query as { network?: string; mode?: string; page?: string; min_reserve?: string };
    const network = q.network || 'solana';
    const page = Number(q.page || 1);
    let res;
    if (q.mode === 'new') {
      res = await cg.getOnchainNewPools(network, page);
    } else if (q.mode === 'megafilter') {
      res = await cg.getOnchainMegafilterPools({
        networks: network,
        page,
        reserve_in_usd_min: q.min_reserve ? Number(q.min_reserve) : undefined,
      });
    } else {
      res = await cg.getOnchainTrendingPools(network, page);
    }
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/pools/:id', async (req) => {
    const { id } = req.params as { id: string };
    const network = String((req.query as { network?: string }).network || 'solana');
    const res = await cg.getOnchainPool(network, id);
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/onchain/:network/tokens/:address', async (req) => {
    const { network, address } = req.params as { network: string; address: string };
    const [info, pools, topHolders, holdersChart] = await Promise.allSettled([
      cg.getOnchainTokenInfo(network, address),
      cg.getOnchainTokenPools(network, address, 1),
      cg.getOnchainTokenTopHolders(network, address),
      cg.getOnchainTokenHoldersChart(network, address),
    ]);
    return {
      ok: true,
      data: {
        info: info.status === 'fulfilled' ? info.value.data : { unavailable: true, reason: info.reason?.message },
        pools: pools.status === 'fulfilled' ? pools.value.data : { unavailable: true, reason: pools.reason?.message },
        topHolders: topHolders.status === 'fulfilled' ? topHolders.value.data : { unavailable: true, reason: topHolders.reason?.message },
        holdersChart: holdersChart.status === 'fulfilled' ? holdersChart.value.data : { unavailable: true, reason: holdersChart.reason?.message },
      },
      meta: {
        attribution: { text: 'On-chain data provided by GeckoTerminal via CoinGecko API', url: 'https://www.geckoterminal.com' },
        retrievalTimestamp: new Date().toISOString(),
      },
    };
  });

  app.get('/api/v1/markets/wallets/:address', async (req) => {
    const { address } = req.params as { address: string };
    const networks = String((req.query as { networks?: string }).networks || 'solana');
    const [balances, pnl] = await Promise.allSettled([
      cg.getWalletBalances(address, networks),
      cg.getWalletPnl(address, networks),
    ]);
    return {
      ok: true,
      data: {
        balances: balances.status === 'fulfilled' ? balances.value.data : { unavailable: true, reason: balances.reason?.message },
        pnl: pnl.status === 'fulfilled' ? pnl.value.data : { unavailable: true, reason: pnl.reason?.message },
      },
      meta: { networks, retrievalTimestamp: new Date().toISOString() },
    };
  });

  app.get('/api/v1/markets/rwas', async (req) => {
    const q = req.query as { page?: string; per_page?: string };
    const res = await cg.getRwasMarkets('usd', Number(q.per_page || 50), Number(q.page || 1));
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/rwas/:id', async (req) => {
    const { id } = req.params as { id: string };
    const res = await cg.getRwaDetail(id);
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/trending', async () => {
    const res = await cg.getTrending();
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/categories', async () => {
    const res = await cg.getCategories();
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/global', async () => {
    const res = await cg.getGlobalMetrics();
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });

  app.get('/api/v1/markets/treasury/:coinId', async (req) => {
    const { coinId } = req.params as { coinId: string };
    const res = await cg.getPublicTreasury(coinId);
    return { ok: true, data: res.data, meta: { source: res.source, retrievalTimestamp: res.retrievalTimestamp, attribution: res.attribution } };
  });
}
