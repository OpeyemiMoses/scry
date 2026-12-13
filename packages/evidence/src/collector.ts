import { hashCanonicalObject, createLogger } from '@scry/shared';
import { CoinGeckoService, type CoinGeckoResponse } from '@scry/market-data';
import {
  getDb,
  evidenceSnapshots,
  evidenceRecords,
  evidenceHashes,
  evidenceMerkleRoots,
} from '@scry/database';
import { buildMerkleTree } from './merkle.js';
import { EvidenceObjectStorage } from './storage.js';

const log = createLogger('evidence-collector');

export interface AssetInput {
  coingeckoId?: string;
  network?: string;
  contractAddress?: string;
  poolAddress?: string;
  rwaId?: string;
  symbol: string;
  name: string;
}

export interface CollectedEvidenceItem {
  evidenceCode: string;
  source: 'coingecko' | 'geckoterminal_onchain';
  sourceEndpoint: string;
  assetIdentifier: string;
  network: string;
  granularity: string | null;
  requestTimestamp: string;
  sourceTimestamp: string | null;
  retrievalTimestamp: string;
  rawPayload: unknown;
  normalizedPayload: Record<string, unknown>;
  canonicalJson: string;
  contentHash: string;
  attribution: { text: string; url: string };
}

export interface CollectedSnapshotResult {
  snapshotId: string;
  merkleRoot: string;
  snapshotHash: string;
  recordCount: number;
  storageBucket: string | null;
  storageKey: string | null;
  records: Array<CollectedEvidenceItem & { id: string; leafIndex: number }>;
  unavailableSources: Array<{ name: string; reason: string }>;
}

export class EvidenceCollector {
  private readonly cg: CoinGeckoService;
  private readonly storage: EvidenceObjectStorage;

  constructor(cg?: CoinGeckoService, storage?: EvidenceObjectStorage) {
    this.cg = cg ?? new CoinGeckoService();
    this.storage = storage ?? new EvidenceObjectStorage();
  }

  public async collectForInquiry(params: {
    inquiryId?: string;
    runId?: string;
    primaryAsset: AssetInput;
    comparisonAssets?: AssetInput[];
    requiredEvidence?: string[];
    isHistoricalReplay?: boolean;
    historicalSnapshotTimestamp?: Date;
  }): Promise<CollectedSnapshotResult> {
    const items: CollectedEvidenceItem[] = [];
    const unavailableSources: Array<{ name: string; reason: string }> = [];
    const network = params.primaryAsset.network || 'solana';
    const assetId =
      params.primaryAsset.coingeckoId ||
      params.primaryAsset.contractAddress ||
      params.primaryAsset.rwaId ||
      params.primaryAsset.symbol.toLowerCase();

    let counter = 0;
    const pushItem = (
      resp: CoinGeckoResponse<unknown>,
      assetIdentifier: string,
      granularity: string | null,
      normalizedPayload: Record<string, unknown>
    ) => {
      counter += 1;
      const evidenceCode = `EV-${String(counter).padStart(2, '0')}`;
      const recordForHash = {
        schemaVersion: '1.0.0',
        evidenceCode,
        source: resp.source,
        sourceEndpoint: resp.endpoint,
        assetIdentifier,
        network,
        granularity,
        requestTimestamp: resp.requestTimestamp,
        sourceTimestamp: resp.sourceTimestamp,
        retrievalTimestamp: resp.retrievalTimestamp,
        normalizedPayload,
      };
      const { canonical, hashHex } = hashCanonicalObject(recordForHash);
      items.push({
        evidenceCode,
        source: resp.source,
        sourceEndpoint: resp.endpoint,
        assetIdentifier,
        network,
        granularity,
        requestTimestamp: resp.requestTimestamp,
        sourceTimestamp: resp.sourceTimestamp,
        retrievalTimestamp: resp.retrievalTimestamp,
        rawPayload: resp.data,
        normalizedPayload,
        canonicalJson: canonical,
        contentHash: hashHex,
        attribution: resp.attribution,
      });
    };

    const safeCollect = async (name: string, fn: () => Promise<void>) => {
      try {
        await fn();
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        log.warn({ name, reason }, 'Evidence source unavailable; recording explicit gap');
        unavailableSources.push({ name, reason });
      }
    };

    // 1. CoinGecko Global Market Context (unless pure historical replay)
    if (!params.isHistoricalReplay) {
      await safeCollect('global_market_context', async () => {
        const res = await this.cg.getGlobalMetrics();
        const d = (res.data as { data?: Record<string, unknown> }).data ?? {};
        pushItem(res, 'global', 'spot', {
          kind: 'global_market_metrics',
          activeCryptocurrencies: d.active_cryptocurrencies ?? null,
          markets: d.markets ?? null,
          totalMarketCapUsd: (d.total_market_cap as Record<string, number> | undefined)?.usd ?? null,
          totalVolume24hUsd: (d.total_volume as Record<string, number> | undefined)?.usd ?? null,
          marketCapChange24hPct: d.market_cap_change_percentage_24h_usd ?? null,
          btcDominancePct: (d.market_cap_percentage as Record<string, number> | undefined)?.btc ?? null,
          solDominancePct: (d.market_cap_percentage as Record<string, number> | undefined)?.sol ?? null,
        });
      });
    }

    let resolvedContractAddress = params.primaryAsset.contractAddress;
    let resolvedOnchainNetwork = network;
    if (!resolvedContractAddress && params.primaryAsset.coingeckoId === 'solana') {
      resolvedContractAddress = 'So11111111111111111111111111111111111111112';
      resolvedOnchainNetwork = 'solana';
    }

    // 2. Primary CoinGecko Coin Overview & Historical OHLC
    if (params.primaryAsset.coingeckoId) {
      const coinId = params.primaryAsset.coingeckoId;
      if (params.isHistoricalReplay && params.historicalSnapshotTimestamp) {
        const snapUnix = Math.floor(params.historicalSnapshotTimestamp.getTime() / 1000);
        const fromUnix = snapUnix - 30 * 86400;
        await safeCollect('historical_ohlc_range', async () => {
          const res = await this.cg.getCoinOhlcRange(coinId, fromUnix, snapUnix, 'daily');
          const candles = res.data;
          const lastCandle = candles[candles.length - 1];
          const firstCandle = candles[0];
          const periodReturnPct =
            firstCandle && lastCandle && firstCandle[4] > 0
              ? ((lastCandle[4] - firstCandle[4]) / firstCandle[4]) * 100
              : null;
          pushItem(res, coinId, 'daily_historical_blind', {
            kind: 'historical_ohlc_snapshot',
            isHistoricalReplay: true,
            asOfTimestamp: params.historicalSnapshotTimestamp!.toISOString(),
            candleCount: candles.length,
            asOfCloseUsd: lastCandle?.[4] ?? null,
            periodHighUsd: candles.length ? Math.max(...candles.map((c) => c[2])) : null,
            periodLowUsd: candles.length ? Math.min(...candles.map((c) => c[3])) : null,
            periodReturn30dPct: periodReturnPct !== null ? Number(periodReturnPct.toFixed(4)) : null,
            recentCandles: candles.slice(-14),
          });
        });
      } else {
        await safeCollect('coin_market_overview', async () => {
          const res = await this.cg.getCoinDetail(coinId);
          const d = res.data;
          const platforms = (d.platforms as Record<string, string | undefined> | undefined) ?? {};
          if (!resolvedContractAddress) {
            if (platforms.solana) {
              resolvedContractAddress = platforms.solana;
              resolvedOnchainNetwork = 'solana';
            } else if (platforms.base) {
              resolvedContractAddress = platforms.base;
              resolvedOnchainNetwork = 'base';
            } else if (platforms.ethereum) {
              resolvedContractAddress = platforms.ethereum;
              resolvedOnchainNetwork = 'eth';
            }
          }
          const md = (d.market_data as Record<string, unknown> | undefined) ?? {};
          const usd = (k: string) => (md[k] as Record<string, number> | undefined)?.usd ?? null;
          pushItem(res, coinId, 'spot', {
            kind: 'coin_market_overview',
            id: d.id,
            symbol: d.symbol,
            name: d.name,
            categories: d.categories ?? [],
            marketCapRank: d.market_cap_rank ?? null,
            currentPriceUsd: usd('current_price'),
            marketCapUsd: usd('market_cap'),
            fullyDilutedValuationUsd: usd('fully_diluted_valuation'),
            totalVolume24hUsd: usd('total_volume'),
            high24hUsd: usd('high_24h'),
            low24hUsd: usd('low_24h'),
            priceChange24hPct: md.price_change_percentage_24h ?? null,
            priceChange7dPct: md.price_change_percentage_7d ?? null,
            priceChange30dPct: md.price_change_percentage_30d ?? null,
            circulatingSupply: md.circulating_supply ?? null,
            totalSupply: md.total_supply ?? null,
            maxSupply: md.max_supply ?? null,
            athUsd: usd('ath'),
            athChangePct: (md.ath_change_percentage as Record<string, number> | undefined)?.usd ?? null,
          });
        });

        await safeCollect('coin_ohlc_7d', async () => {
          const res = await this.cg.getCoinOhlc(coinId, 7);
          const candles = res.data;
          const closes = candles.map((c) => c[4]);
          const returns: number[] = [];
          for (let i = 1; i < closes.length; i++) {
            if (closes[i - 1]! > 0) returns.push(Math.log(closes[i]! / closes[i - 1]!));
          }
          const mean = returns.length ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
          const variance = returns.length
            ? returns.reduce((acc, r) => acc + Math.pow(r - mean, 2), 0) / returns.length
            : 0;
          const stdev = Math.sqrt(variance);
          pushItem(res, coinId, '4h', {
            kind: 'coin_ohlc_7d',
            candleCount: candles.length,
            latestCloseUsd: closes[closes.length - 1] ?? null,
            periodHighUsd: candles.length ? Math.max(...candles.map((c) => c[2])) : null,
            periodLowUsd: candles.length ? Math.min(...candles.map((c) => c[3])) : null,
            sampleLogReturnVolatility: Number(stdev.toFixed(6)),
            recentCandles: candles.slice(-16),
          });
        });
      }
    }

    // 3. Onchain Token Intelligence (Security, GT Score, Holders, Pools, OHLCV)
    if (resolvedContractAddress && !params.isHistoricalReplay) {
      const addr = resolvedContractAddress;
      const onchainNet = resolvedOnchainNetwork;

      await safeCollect('onchain_token_info_security', async () => {
        const res = await this.cg.getOnchainTokenInfo(onchainNet, addr);
        const attrs = ((res.data as { data?: { attributes?: Record<string, unknown> } }).data?.attributes) ?? {};
        pushItem(res, `${onchainNet}:${addr}`, 'spot', {
          kind: 'onchain_token_security_and_info',
          address: attrs.address ?? addr,
          name: attrs.name ?? params.primaryAsset.name,
          symbol: attrs.symbol ?? params.primaryAsset.symbol,
          gtScore: attrs.gt_score ?? null,
          gtScoreDetails: attrs.gt_score_details ?? null,
          gtVerified: attrs.gt_verified ?? null,
          mintAuthority: attrs.mint_authority ?? null,
          freezeAuthority: attrs.freeze_authority ?? null,
          isHoneypot: attrs.is_honeypot ?? null,
          holders: attrs.holders ?? null,
          developerHoldingPct: attrs.developer_holding_percentage ?? null,
        });
      });

      await safeCollect('onchain_token_pools', async () => {
        const res = await this.cg.getOnchainTokenPools(onchainNet, addr, 1);
        const pools = ((res.data as { data?: Array<{ id: string; attributes: Record<string, unknown> }> }).data ?? []).slice(0, 6);
        const totalReserveUsd = pools.reduce((sum, p) => sum + Number(p.attributes.reserve_in_usd || 0), 0);
        pushItem(res, `${onchainNet}:${addr}`, 'spot', {
          kind: 'onchain_dex_pools',
          poolCountSampled: pools.length,
          topPoolsCombinedReserveUsd: Number(totalReserveUsd.toFixed(2)),
          pools: pools.map((p) => ({
            id: p.id,
            name: p.attributes.name,
            address: p.attributes.address,
            baseTokenPriceUsd: p.attributes.base_token_price_usd,
            reserveInUsd: p.attributes.reserve_in_usd,
            volume24hUsd: (p.attributes.volume_usd as Record<string, unknown> | undefined)?.h24 ?? null,
            priceChange24hPct: (p.attributes.price_change_percentage as Record<string, unknown> | undefined)?.h24 ?? null,
            transactions24h: (p.attributes.transactions as Record<string, unknown> | undefined)?.h24 ?? null,
          })),
        });
      });

      await safeCollect('onchain_top_holders', async () => {
        const res = await this.cg.getOnchainTokenTopHolders(onchainNet, addr);
        const attrs = ((res.data as { data?: { attributes?: Record<string, unknown> } }).data?.attributes) ?? {};
        const holders = ((attrs.holders as Array<Record<string, unknown>> | undefined) ?? []).slice(0, 10);
        pushItem(res, `${onchainNet}:${addr}`, 'spot', {
          kind: 'onchain_top_holders',
          lastUpdatedAt: attrs.last_updated_at ?? null,
          top10Holders: holders,
        });
      });

      await safeCollect('onchain_token_ohlcv', async () => {
        const res = await this.cg.getOnchainTokenOhlcv(onchainNet, addr, 'day', 14);
        const list = ((res.data as { data?: { attributes?: { ohlcv_list?: number[][] } } }).data?.attributes?.ohlcv_list) ?? [];
        pushItem(res, `${onchainNet}:${addr}`, 'day', {
          kind: 'onchain_token_ohlcv_14d',
          candleCount: list.length,
          candles: list.slice(0, 14),
        });
      });
    }

    // 4. RWA Asset Intelligence (Tokenized Stocks, ETFs, Commodities)
    if (params.primaryAsset.rwaId && !params.isHistoricalReplay) {
      await safeCollect('rwa_detail', async () => {
        const res = await this.cg.getRwaDetail(params.primaryAsset.rwaId!);
        pushItem(res, `rwa:${params.primaryAsset.rwaId}`, 'spot', {
          kind: 'rwa_asset_detail',
          rwa: res.data,
        });
      });
    }

    // 5. Comparison Assets (Relative Performance)
    if (params.comparisonAssets && params.comparisonAssets.length > 0) {
      for (const comp of params.comparisonAssets) {
        if (comp.coingeckoId) {
          await safeCollect(`comparison_${comp.coingeckoId}`, async () => {
            if (params.isHistoricalReplay && params.historicalSnapshotTimestamp) {
              const snapUnix = Math.floor(params.historicalSnapshotTimestamp.getTime() / 1000);
              const res = await this.cg.getCoinOhlcRange(comp.coingeckoId!, snapUnix - 30 * 86400, snapUnix, 'daily');
              const candles = res.data;
              pushItem(res, comp.coingeckoId!, 'daily_historical_blind', {
                kind: 'comparison_historical_ohlc',
                symbol: comp.symbol,
                asOfCloseUsd: candles[candles.length - 1]?.[4] ?? null,
                candleCount: candles.length,
              });
            } else {
              const res = await this.cg.getSimplePrice(comp.coingeckoId!);
              pushItem(res, comp.coingeckoId!, 'spot', {
                kind: 'comparison_asset_price',
                symbol: comp.symbol,
                metrics: res.data[comp.coingeckoId!] ?? null,
              });
            }
          });
        }
      }
    }

    if (items.length === 0) {
      throw new Error(
        `No market evidence could be collected for asset '${assetId}'. Errors: ${unavailableSources.map((u) => `${u.name}: ${u.reason}`).join('; ')}`
      );
    }

    // Build deterministic Merkle tree over leaf hashes
    const leafHashes = items.map((i) => i.contentHash);
    const tree = buildMerkleTree(leafHashes);

    const snapshotBundle = {
      schemaVersion: '1.0.0',
      assetIdentifier: assetId,
      network,
      isHistoricalReplay: Boolean(params.isHistoricalReplay),
      merkleRoot: tree.root,
      recordCount: items.length,
      unavailableSources,
      records: items.map((i) => ({
        evidenceCode: i.evidenceCode,
        source: i.source,
        sourceEndpoint: i.sourceEndpoint,
        assetIdentifier: i.assetIdentifier,
        requestTimestamp: i.requestTimestamp,
        sourceTimestamp: i.sourceTimestamp,
        retrievalTimestamp: i.retrievalTimestamp,
        contentHash: i.contentHash,
        normalizedPayload: i.normalizedPayload,
      })),
    };
    const { canonical: bundleCanonical, hashHex: snapshotHash } = hashCanonicalObject(snapshotBundle);

    const storageKey = `snapshots/${new Date().toISOString().slice(0, 10)}/${snapshotHash}.json`;
    const uploaded = await this.storage.putCanonicalSnapshot(storageKey, bundleCanonical, snapshotHash);

    const db = getDb();
    const [snapshotRow] = await db
      .insert(evidenceSnapshots)
      .values({
        inquiryId: params.inquiryId ?? null,
        runId: params.runId ?? null,
        schemaVersion: '1.0.0',
        hashAlgorithm: 'sha256',
        merkleRoot: tree.root,
        snapshotHash,
        recordCount: items.length,
        storageBucket: uploaded?.bucket ?? null,
        storageKey: uploaded?.key ?? null,
        isHistoricalReplay: Boolean(params.isHistoricalReplay),
      })
      .returning();

    const snapshotId = snapshotRow!.id;
    const savedRecords: Array<CollectedEvidenceItem & { id: string; leafIndex: number }> = [];

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx]!;
      const [rec] = await db
        .insert(evidenceRecords)
        .values({
          snapshotId,
          evidenceCode: item.evidenceCode,
          source: item.source,
          sourceEndpoint: item.sourceEndpoint,
          assetIdentifier: item.assetIdentifier,
          network: item.network,
          granularity: item.granularity,
          requestTimestamp: new Date(item.requestTimestamp),
          sourceTimestamp: item.sourceTimestamp ? new Date(item.sourceTimestamp) : null,
          retrievalTimestamp: new Date(item.retrievalTimestamp),
          rawPayload: item.rawPayload,
          normalizedPayload: item.normalizedPayload,
          canonicalJson: item.canonicalJson,
          dataSchemaVersion: '1.0.0',
          hashAlgorithm: 'sha256',
          contentHash: item.contentHash,
          provenanceMetadata: { attribution: item.attribution },
          storageKey: uploaded?.key ?? null,
        })
        .returning();

      await db.insert(evidenceHashes).values({
        evidenceRecordId: rec!.id,
        algorithm: 'sha256',
        leafHash: item.contentHash,
        leafIndex: idx,
        merkleProof: tree.proofs[idx]!,
      });

      savedRecords.push({ ...item, id: rec!.id, leafIndex: idx });
    }

    await db.insert(evidenceMerkleRoots).values({
      snapshotId,
      merkleRoot: tree.root,
      leafCount: items.length,
      treeDepth: tree.depth,
    });

    return {
      snapshotId,
      merkleRoot: tree.root,
      snapshotHash,
      recordCount: items.length,
      storageBucket: uploaded?.bucket ?? null,
      storageKey: uploaded?.key ?? null,
      records: savedRecords,
      unavailableSources,
    };
  }
}
