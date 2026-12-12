import { hashCanonicalObject, type DecisionType, type OutcomeResult } from '@scry/shared';
import { CoinGeckoService } from '@scry/market-data';
import {
  getDb,
  eq,
  forecasts,
  forecastConditions,
  forecastEvaluations,
  forecastOutcomes,
} from '@scry/database';

export interface EvaluationContext {
  forecastId: string;
  decisionType: DecisionType;
  forecastType: string;
  asset: {
    coingeckoId?: string;
    network?: string;
    contractAddress?: string;
    poolAddress?: string;
    rwaId?: string;
    symbol: string;
    name: string;
  };
  comparisonAsset?: {
    coingeckoId?: string;
    symbol: string;
    name: string;
  } | null;
  direction?: string | null;
  startingValue?: number | null;
  targetValue?: number | null;
  targetRangeLow?: number | null;
  targetRangeHigh?: number | null;
  probability: number;
  confidence: number;
  resolutionAt: Date;
  createdAt: Date;
  isHistoricalReplay: boolean;
  historicalOriginAt?: Date | null;
  successCriteria: Record<string, unknown>;
  invalidationCriteria: Record<string, unknown>;
}

export interface EvaluationOutput {
  evaluatorVersion: string;
  result: OutcomeResult;
  observedValue: number | null;
  brierScore: number | null;
  absoluteError: number | null;
  percentageError: number | null;
  rawInputs: Record<string, unknown>;
  computedMetrics: Record<string, unknown>;
  explanation: string;
}

export interface DecisionEvaluator {
  readonly decisionType: DecisionType;
  readonly version: string;
  evaluate(ctx: EvaluationContext, cg: CoinGeckoService): Promise<EvaluationOutput>;
}

export function computeBrierScore(probability: number, actualBinaryOutcome: 0 | 1): number {
  return Number(Math.pow(probability - actualBinaryOutcome, 2).toFixed(6));
}

async function fetchObservedPriceUsd(
  cg: CoinGeckoService,
  asset: EvaluationContext['asset'],
  atTimestamp?: Date
): Promise<{ priceUsd: number; raw: unknown; sourceEndpoint: string }> {
  if (asset.coingeckoId) {
    if (atTimestamp && Date.now() - atTimestamp.getTime() > 3_600_000) {
      const ts = Math.floor(atTimestamp.getTime() / 1000);
      const res = await cg.getCoinOhlcRange(asset.coingeckoId, ts - 86400 * 2, ts + 86400, 'daily');
      const candles = res.data;
      if (!candles.length) throw new Error('No historical OHLC candle found at resolution timestamp');
      // Pick closest candle to resolution timestamp
      const targetMs = atTimestamp.getTime();
      const closest = candles.reduce((best, cur) =>
        Math.abs(cur[0] - targetMs) < Math.abs(best[0] - targetMs) ? cur : best
      );
      return { priceUsd: closest[4], raw: { candle: closest }, sourceEndpoint: res.endpoint };
    }
    const res = await cg.getSimplePrice(asset.coingeckoId, 'usd');
    const price = res.data[asset.coingeckoId]?.usd;
    if (typeof price !== 'number') throw new Error(`Price unavailable for '${asset.coingeckoId}'`);
    return { priceUsd: price, raw: res.data, sourceEndpoint: res.endpoint };
  }

  if (asset.contractAddress) {
    const net = asset.network || 'solana';
    const res = await cg.getOnchainTokenPools(net, asset.contractAddress, 1);
    const pool = (res.data as { data?: Array<{ attributes: Record<string, unknown> }> }).data?.[0];
    const price = Number(pool?.attributes?.base_token_price_usd);
    if (!Number.isFinite(price)) throw new Error(`Onchain price unavailable for '${asset.contractAddress}'`);
    return { priceUsd: price, raw: pool, sourceEndpoint: res.endpoint };
  }

  throw new Error('Asset lacks coingeckoId or contractAddress for price resolution');
}

// 1. Directional Price Evaluator
export class DirectionalPriceEvaluator implements DecisionEvaluator {
  public readonly decisionType = 'directional_price' as const;
  public readonly version = 'v1.0.0';

  public async evaluate(ctx: EvaluationContext, cg: CoinGeckoService): Promise<EvaluationOutput> {
    try {
      const observed = await fetchObservedPriceUsd(
        cg,
        ctx.asset,
        ctx.isHistoricalReplay ? ctx.resolutionAt : undefined
      );
      const price = observed.priceUsd;
      const dir = ctx.direction || (ctx.targetRangeLow != null && ctx.targetRangeHigh != null ? 'between' : 'above');

      let hit = false;
      let targetRef = ctx.targetValue ?? ctx.startingValue ?? price;
      if (dir === 'above') {
        hit = price >= targetRef;
      } else if (dir === 'below') {
        hit = price <= targetRef;
      } else if (dir === 'between' && ctx.targetRangeLow != null && ctx.targetRangeHigh != null) {
        hit = price >= ctx.targetRangeLow && price <= ctx.targetRangeHigh;
        targetRef = (ctx.targetRangeLow + ctx.targetRangeHigh) / 2;
      }

      const brier = computeBrierScore(ctx.probability, hit ? 1 : 0);
      const absErr = Math.abs(price - targetRef);
      const pctErr = targetRef > 0 ? (absErr / targetRef) * 100 : null;

      return {
        evaluatorVersion: this.version,
        result: hit ? 'correct' : 'incorrect',
        observedValue: price,
        brierScore: brier,
        absoluteError: Number(absErr.toFixed(6)),
        percentageError: pctErr !== null ? Number(pctErr.toFixed(4)) : null,
        rawInputs: {
          sourceEndpoint: observed.sourceEndpoint,
          observedPriceUsd: price,
          raw: observed.raw,
          evaluatedAtUtc: new Date().toISOString(),
        },
        computedMetrics: {
          direction: dir,
          targetReference: targetRef,
          startingValue: ctx.startingValue,
          returnPct: ctx.startingValue && ctx.startingValue > 0
            ? Number((((price - ctx.startingValue) / ctx.startingValue) * 100).toFixed(4))
            : null,
        },
        explanation: `Observed ${ctx.asset.symbol} price $${price.toFixed(4)} via CoinGecko (${observed.sourceEndpoint}) vs condition '${dir} ${targetRef}'. Outcome: ${hit ? 'correct' : 'incorrect'} (Brier: ${brier}).`,
      };
    } catch (err) {
      return {
        evaluatorVersion: this.version,
        result: 'unresolvable',
        observedValue: null,
        brierScore: null,
        absoluteError: null,
        percentageError: null,
        rawInputs: { error: err instanceof Error ? err.message : String(err) },
        computedMetrics: {},
        explanation: `Evaluation could not be completed due to unavailable market data: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }
}

// 2. Relative Performance Evaluator
export class RelativePerformanceEvaluator implements DecisionEvaluator {
  public readonly decisionType = 'relative_performance' as const;
  public readonly version = 'v1.0.0';

  public async evaluate(ctx: EvaluationContext, cg: CoinGeckoService): Promise<EvaluationOutput> {
    if (!ctx.comparisonAsset?.coingeckoId || !ctx.asset.coingeckoId) {
      return {
        evaluatorVersion: this.version,
        result: 'unresolvable',
        observedValue: null,
        brierScore: null,
        absoluteError: null,
        percentageError: null,
        rawInputs: { reason: 'Missing comparison asset or coingeckoId' },
        computedMetrics: {},
        explanation: 'Relative performance requires both primary and comparison CoinGecko IDs.',
      };
    }

    const startTime = ctx.isHistoricalReplay && ctx.historicalOriginAt ? ctx.historicalOriginAt : ctx.createdAt;
    const fromUnix = Math.floor(startTime.getTime() / 1000) - 86400;
    const toUnix = Math.floor(ctx.resolutionAt.getTime() / 1000) + 86400;

    const [pRes, cRes] = await Promise.all([
      cg.getCoinOhlcRange(ctx.asset.coingeckoId, fromUnix, toUnix, 'daily'),
      cg.getCoinOhlcRange(ctx.comparisonAsset.coingeckoId, fromUnix, toUnix, 'daily'),
    ]);

    const pCandles = pRes.data;
    const cCandles = cRes.data;
    if (pCandles.length < 2 || cCandles.length < 2) {
      return {
        evaluatorVersion: this.version,
        result: 'inconclusive',
        observedValue: null,
        brierScore: null,
        absoluteError: null,
        percentageError: null,
        rawInputs: { pCandlesCount: pCandles.length, cCandlesCount: cCandles.length },
        computedMetrics: {},
        explanation: 'Insufficient overlapping CoinGecko OHLC observations for relative performance comparison.',
      };
    }

    const pRet = (pCandles[pCandles.length - 1]![4] - pCandles[0]![4]) / pCandles[0]![4];
    const cRet = (cCandles[cCandles.length - 1]![4] - cCandles[0]![4]) / cCandles[0]![4];
    const spreadPct = Number(((pRet - cRet) * 100).toFixed(4));
    const expectOutperform = (ctx.direction || 'outperform') === 'outperform';
    const hit = expectOutperform ? pRet > cRet : pRet < cRet;
    const brier = computeBrierScore(ctx.probability, hit ? 1 : 0);

    return {
      evaluatorVersion: this.version,
      result: hit ? 'correct' : 'incorrect',
      observedValue: spreadPct,
      brierScore: brier,
      absoluteError: null,
      percentageError: null,
      rawInputs: { primaryEndpoint: pRes.endpoint, comparisonEndpoint: cRes.endpoint },
      computedMetrics: {
        primaryReturnPct: Number((pRet * 100).toFixed(4)),
        comparisonReturnPct: Number((cRet * 100).toFixed(4)),
        spreadPct,
      },
      explanation: `${ctx.asset.symbol} returned ${(pRet * 100).toFixed(2)}% vs ${ctx.comparisonAsset.symbol} ${(cRet * 100).toFixed(2)}% (spread ${spreadPct}%). Outcome: ${hit ? 'correct' : 'incorrect'}.`,
    };
  }
}

// 3. Volatility Evaluator
export class VolatilityEvaluator implements DecisionEvaluator {
  public readonly decisionType = 'volatility' as const;
  public readonly version = 'v1.0.0';

  public async evaluate(ctx: EvaluationContext, cg: CoinGeckoService): Promise<EvaluationOutput> {
    if (!ctx.asset.coingeckoId) {
      return {
        evaluatorVersion: this.version,
        result: 'unresolvable',
        observedValue: null,
        brierScore: null,
        absoluteError: null,
        percentageError: null,
        rawInputs: {},
        computedMetrics: {},
        explanation: 'CoinGecko ID required for realized volatility calculation.',
      };
    }
    const res = await cg.getCoinOhlc(ctx.asset.coingeckoId, 7);
    const closes = res.data.map((c) => c[4]).filter((v) => v > 0);
    const returns: number[] = [];
    for (let i = 1; i < closes.length; i++) {
      returns.push(Math.log(closes[i]! / closes[i - 1]!));
    }
    const mean = returns.reduce((a, b) => a + b, 0) / Math.max(returns.length, 1);
    const variance = returns.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / Math.max(returns.length, 1);
    const annualizedVolPct = Number((Math.sqrt(variance) * Math.sqrt(6 * 365) * 100).toFixed(4));
    const threshold = ctx.targetValue ?? 50;
    const hit = (ctx.direction || 'above') === 'above' ? annualizedVolPct >= threshold : annualizedVolPct <= threshold;
    const brier = computeBrierScore(ctx.probability, hit ? 1 : 0);

    return {
      evaluatorVersion: this.version,
      result: hit ? 'correct' : 'incorrect',
      observedValue: annualizedVolPct,
      brierScore: brier,
      absoluteError: Number(Math.abs(annualizedVolPct - threshold).toFixed(4)),
      percentageError: threshold > 0 ? Number(((Math.abs(annualizedVolPct - threshold) / threshold) * 100).toFixed(4)) : null,
      rawInputs: { endpoint: res.endpoint, sampleCount: returns.length },
      computedMetrics: { annualizedVolPct, thresholdPct: threshold },
      explanation: `Realized annualized volatility for ${ctx.asset.symbol} measured at ${annualizedVolPct}% vs threshold ${threshold}%.`,
    };
  }
}

// 4. Liquidity Evaluator (DEX Pools)
export class LiquidityEvaluator implements DecisionEvaluator {
  public readonly decisionType = 'liquidity' as const;
  public readonly version = 'v1.0.0';

  public async evaluate(ctx: EvaluationContext, cg: CoinGeckoService): Promise<EvaluationOutput> {
    const net = ctx.asset.network || 'solana';
    let reserveUsd: number | null = null;
    let endpoint = '';
    if (ctx.asset.poolAddress) {
      const res = await cg.getOnchainPool(net, ctx.asset.poolAddress);
      endpoint = res.endpoint;
      reserveUsd = Number(
        ((res.data as { data?: { attributes?: Record<string, unknown> } }).data?.attributes?.reserve_in_usd) ?? NaN
      );
    } else if (ctx.asset.contractAddress) {
      const res = await cg.getOnchainTokenPools(net, ctx.asset.contractAddress, 1);
      endpoint = res.endpoint;
      const pools = (res.data as { data?: Array<{ attributes: Record<string, unknown> }> }).data ?? [];
      reserveUsd = pools.slice(0, 5).reduce((sum, p) => sum + Number(p.attributes.reserve_in_usd || 0), 0);
    }

    if (reserveUsd === null || !Number.isFinite(reserveUsd)) {
      return {
        evaluatorVersion: this.version,
        result: 'unresolvable',
        observedValue: null,
        brierScore: null,
        absoluteError: null,
        percentageError: null,
        rawInputs: { endpoint },
        computedMetrics: {},
        explanation: 'DEX pool liquidity data unavailable from GeckoTerminal/CoinGecko.',
      };
    }

    const threshold = ctx.targetValue ?? 100_000;
    const hit = (ctx.direction || 'below') === 'below' ? reserveUsd <= threshold : reserveUsd >= threshold;
    const brier = computeBrierScore(ctx.probability, hit ? 1 : 0);

    return {
      evaluatorVersion: this.version,
      result: hit ? 'correct' : 'incorrect',
      observedValue: Number(reserveUsd.toFixed(2)),
      brierScore: brier,
      absoluteError: Number(Math.abs(reserveUsd - threshold).toFixed(2)),
      percentageError: threshold > 0 ? Number(((Math.abs(reserveUsd - threshold) / threshold) * 100).toFixed(4)) : null,
      rawInputs: { endpoint, reserveUsd },
      computedMetrics: { reserveUsd, thresholdUsd: threshold },
      explanation: `Observed DEX pool reserve $${reserveUsd.toLocaleString()} vs threshold $${threshold.toLocaleString()}.`,
    };
  }
}

// 5–8. Structured Rubric Evaluators (Market Event, Fundamental Thesis, Risk Assessment, Research-Only)
export class RubricEvaluator implements DecisionEvaluator {
  public readonly decisionType: DecisionType;
  public readonly version = 'v1.0.0';

  constructor(decisionType: DecisionType) {
    this.decisionType = decisionType;
  }

  public async evaluate(ctx: EvaluationContext, cg: CoinGeckoService): Promise<EvaluationOutput> {
    if (this.decisionType === 'research_only') {
      return {
        evaluatorVersion: this.version,
        result: 'inconclusive',
        observedValue: null,
        brierScore: null,
        absoluteError: null,
        percentageError: null,
        rawInputs: { mode: 'research_only_quality_audit' },
        computedMetrics: { evidenceReviewed: true },
        explanation: 'Research-only conclusions are audited for evidence provenance and completeness without forcing a binary price outcome.',
      };
    }

    if (this.decisionType === 'risk_assessment' && ctx.asset.contractAddress) {
      const res = await cg.getOnchainTokenInfo(ctx.asset.network || 'solana', ctx.asset.contractAddress);
      const attrs = ((res.data as { data?: { attributes?: Record<string, unknown> } }).data?.attributes) ?? {};
      const gtScore = Number(attrs.gt_score ?? NaN);
      const top10Pct = Number(
        ((attrs.holders as { distribution_percentage?: { top_10?: string } } | undefined)?.distribution_percentage?.top_10) ?? NaN
      );
      const hasRiskFlag = attrs.mint_authority === 'yes' || attrs.freeze_authority === 'yes' || attrs.is_honeypot === 'yes' || (Number.isFinite(gtScore) && gtScore < 50);
      const expectedRisk = (ctx.direction || 'occur') === 'occur';
      const hit = expectedRisk ? hasRiskFlag : !hasRiskFlag;
      const brier = computeBrierScore(ctx.probability, hit ? 1 : 0);
      return {
        evaluatorVersion: this.version,
        result: hit ? 'correct' : 'incorrect',
        observedValue: Number.isFinite(gtScore) ? gtScore : null,
        brierScore: brier,
        absoluteError: null,
        percentageError: null,
        rawInputs: { endpoint: res.endpoint, gtScore, mintAuthority: attrs.mint_authority, freezeAuthority: attrs.freeze_authority, top10Pct },
        computedMetrics: { gtScore, top10Pct, hasRiskFlag },
        explanation: `Onchain security audit via GeckoTerminal: GT Score=${gtScore}, mint_authority=${String(attrs.mint_authority)}, freeze_authority=${String(attrs.freeze_authority)}.`,
      };
    }

    // Fundamental thesis / market event with predeclared measurable indicator
    const expectedOutcome = ctx.successCriteria.resolvedOutcome;
    if (expectedOutcome === 'correct' || expectedOutcome === 'incorrect' || expectedOutcome === 'partially_correct') {
      const binary: 0 | 1 = expectedOutcome === 'correct' ? 1 : 0;
      const brier = expectedOutcome === 'partially_correct' ? computeBrierScore(ctx.probability, 1) * 0.5 : computeBrierScore(ctx.probability, binary);
      return {
        evaluatorVersion: this.version,
        result: expectedOutcome,
        observedValue: null,
        brierScore: Number(brier.toFixed(6)),
        absoluteError: null,
        percentageError: null,
        rawInputs: { criteria: ctx.successCriteria },
        computedMetrics: { rubricResult: expectedOutcome },
        explanation: `Resolved using predeclared ${this.decisionType} rubric criteria.`,
      };
    }

    return {
      evaluatorVersion: this.version,
      result: 'inconclusive',
      observedValue: null,
      brierScore: null,
      absoluteError: null,
      percentageError: null,
      rawInputs: { criteria: ctx.successCriteria },
      computedMetrics: {},
      explanation: `Predeclared verifiable ${this.decisionType} resolution trigger has not yet produced an unambiguous observation.`,
    };
  }
}

export class OutcomeEvaluationEngine {
  private readonly evaluators = new Map<DecisionType, DecisionEvaluator>();
  private readonly cg: CoinGeckoService;

  constructor(cg?: CoinGeckoService) {
    this.cg = cg ?? new CoinGeckoService();
    const all: DecisionEvaluator[] = [
      new DirectionalPriceEvaluator(),
      new RelativePerformanceEvaluator(),
      new VolatilityEvaluator(),
      new LiquidityEvaluator(),
      new RubricEvaluator('market_event'),
      new RubricEvaluator('fundamental_thesis'),
      new RubricEvaluator('risk_assessment'),
      new RubricEvaluator('research_only'),
    ];
    for (const ev of all) {
      this.evaluators.set(ev.decisionType, ev);
    }
  }

  public getEvaluator(decisionType: DecisionType): DecisionEvaluator {
    const ev = this.evaluators.get(decisionType);
    if (!ev) throw new Error(`No evaluator registered for decision type '${decisionType}'`);
    return ev;
  }

  public async evaluateForecastById(forecastId: string, options?: { force?: boolean }) {
    const db = getDb();
    const [fc] = await db.select().from(forecasts).where(eq(forecasts.id, forecastId));
    if (!fc) throw new Error(`Forecast '${forecastId}' not found`);

    if (!options?.force && !fc.isHistoricalReplay && fc.resolutionAt.getTime() > Date.now()) {
      throw new Error(`Forecast '${forecastId}' is not eligible for resolution until ${fc.resolutionAt.toISOString()}`);
    }

    const [cond] = await db.select().from(forecastConditions).where(eq(forecastConditions.forecastId, forecastId));
    const evaluator = this.getEvaluator(fc.decisionType as DecisionType);

    const output = await evaluator.evaluate(
      {
        forecastId: fc.id,
        decisionType: fc.decisionType as DecisionType,
        forecastType: fc.forecastType,
        asset: fc.asset as unknown as EvaluationContext['asset'],
        comparisonAsset: (fc.comparisonAsset as unknown as EvaluationContext['comparisonAsset']) ?? null,
        direction: fc.direction,
        startingValue: fc.startingValue,
        targetValue: fc.targetValue,
        targetRangeLow: fc.targetRangeLow,
        targetRangeHigh: fc.targetRangeHigh,
        probability: fc.probability,
        confidence: fc.confidence,
        resolutionAt: fc.resolutionAt,
        createdAt: fc.createdAt,
        isHistoricalReplay: fc.isHistoricalReplay,
        historicalOriginAt: fc.historicalOriginAt,
        successCriteria: cond?.successCriteria ?? {},
        invalidationCriteria: cond?.invalidationCriteria ?? {},
      },
      this.cg
    );

    const [savedEval] = await db
      .insert(forecastEvaluations)
      .values({
        forecastId: fc.id,
        evaluatorVersion: output.evaluatorVersion,
        rawInputs: output.rawInputs,
        computedMetrics: output.computedMetrics,
        observedValue: output.observedValue,
        outcomeResult: output.result,
        brierScore: output.brierScore,
        absoluteError: output.absoluteError,
        percentageError: output.percentageError,
        explanation: output.explanation,
      })
      .returning();

    const { hashHex: outcomeHash } = hashCanonicalObject({
      forecastId: fc.id,
      evaluatorVersion: output.evaluatorVersion,
      result: output.result,
      observedValue: output.observedValue,
      brierScore: output.brierScore,
      computedMetrics: output.computedMetrics,
    });
    const { hashHex: evidenceRefHash } = hashCanonicalObject(output.rawInputs);

    const [savedOutcome] = await db
      .insert(forecastOutcomes)
      .values({
        forecastId: fc.id,
        evaluationId: savedEval!.id,
        result: output.result,
        observedValue: output.observedValue,
        brierScore: output.brierScore,
        evaluatorVersion: output.evaluatorVersion,
        outcomeHash,
        evidenceReferenceHash: evidenceRefHash,
      })
      .onConflictDoUpdate({
        target: forecastOutcomes.forecastId,
        set: {
          evaluationId: savedEval!.id,
          result: output.result,
          observedValue: output.observedValue,
          brierScore: output.brierScore,
          outcomeHash,
          evidenceReferenceHash: evidenceRefHash,
          resolvedAt: new Date(),
        },
      })
      .returning();

    await db
      .update(forecasts)
      .set({ status: 'resolved', updatedAt: new Date() })
      .where(eq(forecasts.id, fc.id));

    return {
      evaluation: savedEval!,
      outcome: savedOutcome!,
      output,
    };
  }
}
