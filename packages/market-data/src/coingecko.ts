import Redis from 'ioredis';
import {
  createLogger,
  loadEnv,
  optionalEnv,
  ProviderUnavailableError,
  RateLimitError,
} from '@scry/shared';
import { getDb, providerHealth } from '@scry/database';

const log = createLogger('coingecko-service');

export interface CoinGeckoResponse<T> {
  data: T;
  source: 'coingecko' | 'geckoterminal_onchain';
  endpoint: string;
  requestTimestamp: string;
  retrievalTimestamp: string;
  sourceTimestamp: string | null;
  cached: boolean;
  attribution: {
    text: string;
    url: string;
  };
}

interface CircuitState {
  consecutiveFailures: number;
  openUntilMs: number;
}

export class CoinGeckoService {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private redis: Redis | null = null;
  private circuit: CircuitState = { consecutiveFailures: 0, openUntilMs: 0 };
  private readonly failureThreshold = 5;
  private readonly circuitCooldownMs = 30_000;

  constructor(options?: { apiKey?: string; baseUrl?: string; redisUrl?: string }) {
    loadEnv();
    this.apiKey = options?.apiKey || optionalEnv('COINGECKO_API_KEY');
    this.baseUrl = (options?.baseUrl || optionalEnv('COINGECKO_API_BASE_URL', 'https://pro-api.coingecko.com/api/v3')).replace(/\/$/, '');
    const redisUrl = options?.redisUrl || optionalEnv('REDIS_URL');
    if (redisUrl) {
      this.redis = new Redis(redisUrl, {
        maxRetriesPerRequest: 2,
        enableReadyCheck: false,
        lazyConnect: true,
      });
      this.redis.on('error', (err) => log.warn({ err: err.message }, 'Redis cache connection error'));
    }
  }

  public async close(): Promise<void> {
    if (this.redis) {
      await this.redis.quit().catch(() => {});
      this.redis = null;
    }
  }

  private assertCircuitClosed(): void {
    if (Date.now() < this.circuit.openUntilMs) {
      throw new ProviderUnavailableError(
        'CoinGecko',
        `Circuit breaker open until ${new Date(this.circuit.openUntilMs).toISOString()}`
      );
    }
  }

  private recordSuccess(): void {
    this.circuit.consecutiveFailures = 0;
    this.circuit.openUntilMs = 0;
  }

  private recordFailure(): void {
    this.circuit.consecutiveFailures += 1;
    if (this.circuit.consecutiveFailures >= this.failureThreshold) {
      this.circuit.openUntilMs = Date.now() + this.circuitCooldownMs;
      log.error({ openUntil: new Date(this.circuit.openUntilMs).toISOString() }, 'CoinGecko circuit breaker opened');
    }
  }

  private async logHealth(endpoint: string, statusCode: number | null, latencyMs: number, ok: boolean, errorMessage?: string): Promise<void> {
    try {
      const db = getDb();
      await db.insert(providerHealth).values({
        provider: 'coingecko',
        endpoint: endpoint.slice(0, 200),
        statusCode,
        latencyMs,
        ok,
        errorMessage: errorMessage?.slice(0, 500),
      });
    } catch {
      // Non-fatal telemetry write
    }
  }

  public async request<T>(
    endpointPath: string,
    params?: Record<string, string | number | boolean | undefined>,
    options?: { cacheTtlSeconds?: number; bypassCache?: boolean; maxRetries?: number }
  ): Promise<CoinGeckoResponse<T>> {
    this.assertCircuitClosed();

    const url = new URL(`${this.baseUrl}${endpointPath}`);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && v !== '') {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const fullEndpoint = `${url.pathname}${url.search}`;
    const isOnchain = endpointPath.startsWith('/onchain');
    const source: 'coingecko' | 'geckoterminal_onchain' = isOnchain ? 'geckoterminal_onchain' : 'coingecko';
    const attribution = isOnchain
      ? { text: 'On-chain data provided by GeckoTerminal via CoinGecko API', url: 'https://www.geckoterminal.com' }
      : { text: 'Data powered by CoinGecko', url: 'https://www.coingecko.com/en/api' };

    const cacheKey = `scry:cg:${fullEndpoint}`;
    const cacheTtl = options?.cacheTtlSeconds ?? 30;

    if (!options?.bypassCache && cacheTtl > 0 && this.redis) {
      try {
        const cached = await this.redis.get(cacheKey);
        if (cached) {
          const parsed = JSON.parse(cached) as CoinGeckoResponse<T>;
          return { ...parsed, cached: true };
        }
      } catch {
        // Ignore Redis read failures and fall through to live CoinGecko
      }
    }

    if (!this.apiKey) {
      throw new ProviderUnavailableError('CoinGecko', 'COINGECKO_API_KEY is not configured');
    }

    const maxRetries = options?.maxRetries ?? 3;
    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const requestTimestamp = new Date().toISOString();
      const t0 = Date.now();
      try {
        const resp = await fetch(url.toString(), {
          method: 'GET',
          headers: {
            'x-cg-pro-api-key': this.apiKey,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(20_000),
        });
        const latencyMs = Date.now() - t0;
        const retrievalTimestamp = new Date().toISOString();

        if (resp.status === 429) {
          await this.logHealth(fullEndpoint, 429, latencyMs, false, 'Rate limited');
          if (attempt < maxRetries) {
            await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
            continue;
          }
          this.recordFailure();
          throw new RateLimitError('CoinGecko API rate limit reached');
        }

        if (!resp.ok) {
          const errBody = await resp.text().catch(() => '');
          await this.logHealth(fullEndpoint, resp.status, latencyMs, false, errBody);
          if (resp.status >= 500 && attempt < maxRetries) {
            await new Promise((r) => setTimeout(r, 750 * Math.pow(2, attempt)));
            continue;
          }
          if (resp.status >= 500) this.recordFailure();
          throw new ProviderUnavailableError('CoinGecko', `HTTP ${resp.status}: ${errBody.slice(0, 240)}`, {
            status: resp.status,
            endpoint: fullEndpoint,
          });
        }

        const data = (await resp.json()) as T;
        this.recordSuccess();
        void this.logHealth(fullEndpoint, resp.status, latencyMs, true);

        const sourceTimestamp = this.extractSourceTimestamp(data);
        const wrapped: CoinGeckoResponse<T> = {
          data,
          source,
          endpoint: fullEndpoint,
          requestTimestamp,
          retrievalTimestamp,
          sourceTimestamp,
          cached: false,
          attribution,
        };

        if (cacheTtl > 0 && this.redis) {
          this.redis.setex(cacheKey, cacheTtl, JSON.stringify(wrapped)).catch(() => {});
        }
        return wrapped;
      } catch (err) {
        lastError = err;
        if (err instanceof RateLimitError || err instanceof ProviderUnavailableError) {
          if (attempt >= maxRetries) throw err;
        } else if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
        }
      }
    }

    this.recordFailure();
    throw lastError instanceof Error
      ? new ProviderUnavailableError('CoinGecko', lastError.message)
      : new ProviderUnavailableError('CoinGecko', 'Request failed after retries');
  }

  private extractSourceTimestamp(data: unknown): string | null {
    if (!data || typeof data !== 'object') return null;
    const obj = data as Record<string, unknown>;
    if (typeof obj.last_updated === 'string') return obj.last_updated;
    const nested = obj.data as Record<string, unknown> | undefined;
    const attrs = nested?.attributes as Record<string, unknown> | undefined;
    if (typeof attrs?.last_updated_at === 'string') return attrs.last_updated_at;
    return null;
  }

  // ==================== API KEY & HEALTH ====================
  getKeyUsage() {
    return this.request<Record<string, unknown>>('/key', undefined, { cacheTtlSeconds: 15 });
  }

  ping() {
    return this.request<{ gecko_says: string }>('/ping', undefined, { cacheTtlSeconds: 15 });
  }

  // ==================== SEARCH & DISCOVERY ====================
  search(query: string) {
    return this.request<Record<string, unknown>>('/search', { query }, { cacheTtlSeconds: 60 });
  }

  getTrending() {
    return this.request<Record<string, unknown>>('/search/trending', undefined, { cacheTtlSeconds: 60 });
  }

  getGlobalMetrics() {
    return this.request<Record<string, unknown>>('/global', undefined, { cacheTtlSeconds: 60 });
  }

  getTopGainersLosers(vsCurrency = 'usd', duration: '1h' | '24h' | '7d' | '14d' | '30d' = '24h') {
    return this.request<Record<string, unknown>>(
      '/coins/top_gainers_losers',
      { vs_currency: vsCurrency, duration },
      { cacheTtlSeconds: 60 }
    );
  }

  // ==================== COINS & MARKETS ====================
  getCoinsMarkets(params: {
    vs_currency?: string;
    ids?: string;
    category?: string;
    order?: string;
    per_page?: number;
    page?: number;
    sparkline?: boolean;
    price_change_percentage?: string;
  } = {}) {
    return this.request<Array<Record<string, unknown>>>(
      '/coins/markets',
      {
        vs_currency: params.vs_currency ?? 'usd',
        ids: params.ids,
        category: params.category,
        order: params.order ?? 'market_cap_desc',
        per_page: params.per_page ?? 50,
        page: params.page ?? 1,
        sparkline: params.sparkline ?? false,
        price_change_percentage: params.price_change_percentage ?? '1h,24h,7d,30d',
      },
      { cacheTtlSeconds: 30 }
    );
  }

  getSimplePrice(ids: string, vsCurrencies = 'usd') {
    return this.request<Record<string, Record<string, number>>>(
      '/simple/price',
      {
        ids,
        vs_currencies: vsCurrencies,
        include_market_cap: true,
        include_24hr_vol: true,
        include_24hr_change: true,
        include_last_updated_at: true,
      },
      { cacheTtlSeconds: 15 }
    );
  }

  getCoinDetail(id: string) {
    return this.request<Record<string, unknown>>(
      `/coins/${encodeURIComponent(id)}`,
      {
        localization: false,
        tickers: true,
        market_data: true,
        community_data: true,
        developer_data: true,
        sparkline: false,
      },
      { cacheTtlSeconds: 45 }
    );
  }

  getCoinTickers(id: string, page = 1) {
    return this.request<Record<string, unknown>>(
      `/coins/${encodeURIComponent(id)}/tickers`,
      { page, include_exchange_logo: true, depth: true },
      { cacheTtlSeconds: 45 }
    );
  }

  getCoinMarketChart(id: string, days: string | number = 30, vsCurrency = 'usd') {
    return this.request<Record<string, unknown>>(
      `/coins/${encodeURIComponent(id)}/market_chart`,
      { vs_currency: vsCurrency, days },
      { cacheTtlSeconds: 60 }
    );
  }

  getCoinMarketChartRange(id: string, fromUnix: number, toUnix: number, vsCurrency = 'usd') {
    return this.request<Record<string, unknown>>(
      `/coins/${encodeURIComponent(id)}/market_chart/range`,
      { vs_currency: vsCurrency, from: fromUnix, to: toUnix },
      { cacheTtlSeconds: 300 }
    );
  }

  getCoinOhlc(id: string, days: 1 | 7 | 14 | 30 | 90 | 180 | 365 = 7, vsCurrency = 'usd') {
    return this.request<Array<[number, number, number, number, number]>>(
      `/coins/${encodeURIComponent(id)}/ohlc`,
      { vs_currency: vsCurrency, days },
      { cacheTtlSeconds: 60 }
    );
  }

  getCoinOhlcRange(id: string, fromUnix: number, toUnix: number, interval: 'daily' | 'hourly' = 'daily', vsCurrency = 'usd') {
    return this.request<Array<[number, number, number, number, number]>>(
      `/coins/${encodeURIComponent(id)}/ohlc/range`,
      { vs_currency: vsCurrency, from: fromUnix, to: toUnix, interval },
      { cacheTtlSeconds: 300 }
    );
  }

  getCategories(order = 'market_cap_desc') {
    return this.request<Array<Record<string, unknown>>>('/coins/categories', { order }, { cacheTtlSeconds: 120 });
  }

  getExchanges(perPage = 50, page = 1) {
    return this.request<Array<Record<string, unknown>>>('/exchanges', { per_page: perPage, page }, { cacheTtlSeconds: 120 });
  }

  getDerivatives() {
    return this.request<Array<Record<string, unknown>>>('/derivatives', undefined, { cacheTtlSeconds: 60 });
  }

  getPublicTreasury(coinId: string) {
    return this.request<Record<string, unknown>>(
      `/companies/public_treasury/${encodeURIComponent(coinId)}`,
      undefined,
      { cacheTtlSeconds: 300 }
    );
  }

  getNftsList(perPage = 25, page = 1) {
    return this.request<Array<Record<string, unknown>>>('/nfts/list', { per_page: perPage, page }, { cacheTtlSeconds: 300 });
  }

  // ==================== ONCHAIN DEX, HOLDERS & SECURITY ====================
  getOnchainNetworks(page = 1) {
    return this.request<Record<string, unknown>>('/onchain/networks', { page }, { cacheTtlSeconds: 600 });
  }

  getOnchainTrendingPools(network = 'solana', page = 1) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/trending_pools`,
      { page },
      { cacheTtlSeconds: 30 }
    );
  }

  getOnchainNewPools(network = 'solana', page = 1) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/new_pools`,
      { page },
      { cacheTtlSeconds: 30 }
    );
  }

  getOnchainMegafilterPools(params: {
    networks?: string;
    sort?: string;
    page?: number;
    reserve_in_usd_min?: number;
    h24_volume_usd_min?: number;
    checks?: string;
  } = {}) {
    return this.request<Record<string, unknown>>(
      '/onchain/pools/megafilter',
      {
        networks: params.networks ?? 'solana',
        sort: params.sort ?? 'h24_volume_usd_desc',
        page: params.page ?? 1,
        reserve_in_usd_min: params.reserve_in_usd_min,
        h24_volume_usd_min: params.h24_volume_usd_min,
        checks: params.checks,
      },
      { cacheTtlSeconds: 30 }
    );
  }

  getOnchainPool(network: string, poolAddress: string) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/pools/${encodeURIComponent(poolAddress)}`,
      { include: 'base_token,quote_token,dex' },
      { cacheTtlSeconds: 20 }
    );
  }

  getOnchainPoolOhlcv(network: string, poolAddress: string, timeframe: 'day' | 'hour' | 'minute' = 'hour', limit = 100) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/pools/${encodeURIComponent(poolAddress)}/ohlcv/${timeframe}`,
      { limit },
      { cacheTtlSeconds: 45 }
    );
  }

  getOnchainTokenInfo(network: string, tokenAddress: string) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(tokenAddress)}/info`,
      undefined,
      { cacheTtlSeconds: 45 }
    );
  }

  getOnchainTokenPools(network: string, tokenAddress: string, page = 1) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(tokenAddress)}/pools`,
      { page },
      { cacheTtlSeconds: 30 }
    );
  }

  getOnchainTokenOhlcv(network: string, tokenAddress: string, timeframe: 'day' | 'hour' | 'minute' = 'day', limit = 60, beforeTimestamp?: number) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(tokenAddress)}/ohlcv/${timeframe}`,
      { limit, before_timestamp: beforeTimestamp },
      { cacheTtlSeconds: 60 }
    );
  }

  getOnchainTokenTopHolders(network: string, tokenAddress: string) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(tokenAddress)}/top_holders`,
      undefined,
      { cacheTtlSeconds: 120 }
    );
  }

  getOnchainTokenHoldersChart(network: string, tokenAddress: string) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(tokenAddress)}/holders_chart`,
      undefined,
      { cacheTtlSeconds: 120 }
    );
  }

  getOnchainTokenTrades(network: string, tokenAddress: string) {
    return this.request<Record<string, unknown>>(
      `/onchain/networks/${encodeURIComponent(network)}/tokens/${encodeURIComponent(tokenAddress)}/trades`,
      undefined,
      { cacheTtlSeconds: 20 }
    );
  }

  // ==================== WALLETS (networks param required!) ====================
  getWalletBalances(walletAddress: string, networks = 'solana') {
    return this.request<Record<string, unknown>>(
      `/onchain/wallets/${encodeURIComponent(walletAddress)}/balances`,
      { networks },
      { cacheTtlSeconds: 30 }
    );
  }

  getWalletPnl(walletAddress: string, networks = 'solana') {
    return this.request<Record<string, unknown>>(
      `/onchain/wallets/${encodeURIComponent(walletAddress)}/pnl`,
      { networks },
      { cacheTtlSeconds: 60 }
    );
  }

  // ==================== RWAs (Tokenized Stocks, ETFs, Commodities) ====================
  getRwasList(perPage = 50, page = 1) {
    return this.request<Array<Record<string, unknown>>>('/rwas/list', { per_page: perPage, page }, { cacheTtlSeconds: 300 });
  }

  getRwasMarkets(vsCurrency = 'usd', perPage = 50, page = 1) {
    return this.request<Array<Record<string, unknown>>>(
      '/rwas/markets',
      { vs_currency: vsCurrency, per_page: perPage, page },
      { cacheTtlSeconds: 60 }
    );
  }

  getRwaDetail(rwaId: string) {
    return this.request<Record<string, unknown>>(`/rwas/${encodeURIComponent(rwaId)}`, undefined, { cacheTtlSeconds: 60 });
  }
}
