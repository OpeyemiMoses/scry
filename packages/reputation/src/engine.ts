import { hashCanonicalObject } from '@scry/shared';
import {
  getDb,
  eq,
  and,
  forecasts,
  forecastOutcomes,
  forecastEvaluations,
  reputationScores,
  performanceMetrics,
  scoreCalculations,
  rankings,
} from '@scry/database';

export interface CalibrationBucket {
  rangeLabel: string;
  minProb: number;
  maxProb: number;
  count: number;
  meanPredictedProbability: number;
  observedFrequency: number;
  calibrationGap: number;
}

export interface ForecastObservation {
  forecastId: string;
  category: string;
  horizonSeconds: number;
  probability: number;
  confidence: number;
  result: string;
  brierScore: number | null;
  absoluteError: number | null;
  percentageError: number | null;
  resolvedAt: Date;
}

export interface ReputationComputation {
  scoreVersion: string;
  qualificationTier: 'provisional' | 'emerging' | 'established';
  credibilityScore: number | null;
  resolvedCount: number;
  unresolvedCount: number;
  brierScore: number | null;
  calibrationError: number | null;
  accuracy: number | null;
  directionalAccuracy: number | null;
  meanAbsoluteError: number | null;
  meanAbsolutePercentageError: number | null;
  invalidationRate: number | null;
  avgConfidence: number | null;
  confidenceInterval95: { low: number | null; high: number | null };
  calibrationBuckets: CalibrationBucket[];
  explanation: Record<string, unknown>;
}

/**
 * Wilson score 95% confidence interval for binomial proportion (accuracy).
 */
export function wilsonConfidenceInterval(successes: number, total: number, z = 1.96): { low: number | null; high: number | null } {
  if (total <= 0) return { low: null, high: null };
  const p = successes / total;
  const denom = 1 + (z * z) / total;
  const center = p + (z * z) / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total);
  return {
    low: Number(Math.max(0, (center - margin) / denom).toFixed(4)),
    high: Number(Math.min(1, (center + margin) / denom).toFixed(4)),
  };
}

/**
 * Expected Calibration Error (ECE) across 5 probability reliability bins.
 */
export function computeCalibration(observations: ForecastObservation[]): {
  ece: number | null;
  buckets: CalibrationBucket[];
} {
  const scored = observations.filter((o) => o.result === 'correct' || o.result === 'incorrect');
  if (scored.length === 0) return { ece: null, buckets: [] };

  const bins = [
    { label: '0-20%', min: 0, max: 0.2 },
    { label: '20-40%', min: 0.2, max: 0.4 },
    { label: '40-60%', min: 0.4, max: 0.6 },
    { label: '60-80%', min: 0.6, max: 0.8 },
    { label: '80-100%', min: 0.8, max: 1.01 },
  ];

  const buckets: CalibrationBucket[] = [];
  let weightedGapSum = 0;

  for (const bin of bins) {
    const members = scored.filter((o) => o.probability >= bin.min && o.probability < bin.max);
    if (members.length === 0) continue;
    const meanProb = members.reduce((s, m) => s + m.probability, 0) / members.length;
    const obsFreq = members.filter((m) => m.result === 'correct').length / members.length;
    const gap = Math.abs(meanProb - obsFreq);
    weightedGapSum += (members.length / scored.length) * gap;
    buckets.push({
      rangeLabel: bin.label,
      minProb: bin.min,
      maxProb: Math.min(bin.max, 1),
      count: members.length,
      meanPredictedProbability: Number(meanProb.toFixed(4)),
      observedFrequency: Number(obsFreq.toFixed(4)),
      calibrationGap: Number(gap.toFixed(4)),
    });
  }

  return {
    ece: Number(weightedGapSum.toFixed(4)),
    buckets,
  };
}

/**
 * Transparent, statistically responsible reputation computation v1.0.0.
 * Never reduces performance to raw win-rate; accounts for Brier skill, calibration, and sample size.
 */
export function computeReputationMetrics(
  resolved: ForecastObservation[],
  unresolvedCount: number
): ReputationComputation {
  const scored = resolved.filter((r) => r.result === 'correct' || r.result === 'incorrect');
  const resolvedCount = resolved.length;
  const correctCount = scored.filter((r) => r.result === 'correct').length;
  const invalidatedCount = resolved.filter((r) => r.result === 'invalidated').length;

  const accuracy = scored.length > 0 ? Number((correctCount / scored.length).toFixed(4)) : null;
  const brierValues = resolved.map((r) => r.brierScore).filter((v): v is number => typeof v === 'number');
  const brierScore = brierValues.length > 0
    ? Number((brierValues.reduce((a, b) => a + b, 0) / brierValues.length).toFixed(4))
    : null;

  const maeValues = resolved.map((r) => r.absoluteError).filter((v): v is number => typeof v === 'number');
  const meanAbsoluteError = maeValues.length > 0
    ? Number((maeValues.reduce((a, b) => a + b, 0) / maeValues.length).toFixed(6))
    : null;

  const mapeValues = resolved.map((r) => r.percentageError).filter((v): v is number => typeof v === 'number');
  const meanAbsolutePercentageError = mapeValues.length > 0
    ? Number((mapeValues.reduce((a, b) => a + b, 0) / mapeValues.length).toFixed(4))
    : null;

  const avgConfidence = resolved.length > 0
    ? Number((resolved.reduce((s, r) => s + r.confidence, 0) / resolved.length).toFixed(4))
    : null;

  const invalidationRate = resolvedCount > 0 ? Number((invalidatedCount / resolvedCount).toFixed(4)) : null;
  const { ece: calibrationError, buckets: calibrationBuckets } = computeCalibration(resolved);
  const ci = wilsonConfidenceInterval(correctCount, scored.length);

  let qualificationTier: 'provisional' | 'emerging' | 'established' = 'provisional';
  if (scored.length >= 10) qualificationTier = 'established';
  else if (scored.length >= 3) qualificationTier = 'emerging';

  // Credibility score (0..100) uses Bayesian sample shrinkage toward baseline 50 until sample size grows
  let credibilityScore: number | null = null;
  if (scored.length > 0 && brierScore !== null) {
    // Brier skill component: Brier 0.0 -> 100, Brier 0.25 (random) -> 50, Brier 0.5 -> 0
    const brierComponent = Math.max(0, Math.min(100, (1 - brierScore * 2) * 100));
    const calibrationComponent = calibrationError !== null ? Math.max(0, (1 - calibrationError) * 100) : 50;
    const rawComposite = brierComponent * 0.65 + calibrationComponent * 0.35;
    // Shrinkage factor n / (n + 5) prevents 1/1 lucky forecasts from topping established analysts
    const shrinkageWeight = scored.length / (scored.length + 5);
    credibilityScore = Number((shrinkageWeight * rawComposite + (1 - shrinkageWeight) * 50).toFixed(2));
  }

  return {
    scoreVersion: '1.0.0',
    qualificationTier,
    credibilityScore,
    resolvedCount,
    unresolvedCount,
    brierScore,
    calibrationError,
    accuracy,
    directionalAccuracy: accuracy,
    meanAbsoluteError,
    meanAbsolutePercentageError,
    invalidationRate,
    avgConfidence,
    confidenceInterval95: ci,
    calibrationBuckets,
    explanation: {
      methodology: 'Scry Reputation v1.0.0: 65% Brier Skill + 35% Calibration Accuracy with n/(n+5) Bayesian sample-size shrinkage',
      minimumForEstablished: 10,
      minimumForEmerging: 3,
      scoredObservations: scored.length,
    },
  };
}

export class ReputationService {
  public async recalculateForResearcher(userId: string): Promise<ReputationComputation> {
    const db = getDb();
    const userForecasts = await db.select().from(forecasts).where(eq(forecasts.authorUserId, userId));

    const resolvedObs: ForecastObservation[] = [];
    let unresolvedCount = 0;

    for (const fc of userForecasts) {
      if (fc.status !== 'resolved') {
        if (fc.status === 'published' || fc.status === 'evaluating') unresolvedCount += 1;
        continue;
      }
      const [out] = await db.select().from(forecastOutcomes).where(eq(forecastOutcomes.forecastId, fc.id));
      if (!out) continue;
      const [ev] = await db.select().from(forecastEvaluations).where(eq(forecastEvaluations.id, out.evaluationId));
      resolvedObs.push({
        forecastId: fc.id,
        category: fc.decisionType,
        horizonSeconds: fc.horizonSeconds,
        probability: fc.probability,
        confidence: fc.confidence,
        result: out.result,
        brierScore: out.brierScore,
        absoluteError: ev?.absoluteError ?? null,
        percentageError: ev?.percentageError ?? null,
        resolvedAt: out.resolvedAt,
      });
    }

    const metrics = computeReputationMetrics(resolvedObs, unresolvedCount);

    const existing = await db.select().from(reputationScores).where(eq(reputationScores.userId, userId));
    if (existing.length === 0) {
      await db.insert(reputationScores).values({
        subjectType: 'user',
        userId,
        scoreVersion: metrics.scoreVersion,
        credibilityScore: metrics.credibilityScore,
        qualificationTier: metrics.qualificationTier,
        resolvedForecastCount: metrics.resolvedCount,
        unresolvedForecastCount: metrics.unresolvedCount,
        brierScore: metrics.brierScore,
        calibrationError: metrics.calibrationError,
        accuracy: metrics.accuracy,
        directionalAccuracy: metrics.directionalAccuracy,
        meanAbsoluteError: metrics.meanAbsoluteError,
        meanAbsolutePercentageError: metrics.meanAbsolutePercentageError,
        invalidationRate: metrics.invalidationRate,
        avgConfidence: metrics.avgConfidence,
        confidenceIntervalLow: metrics.confidenceInterval95.low,
        confidenceIntervalHigh: metrics.confidenceInterval95.high,
        explanation: metrics.explanation,
      });
    } else {
      await db
        .update(reputationScores)
        .set({
          credibilityScore: metrics.credibilityScore,
          qualificationTier: metrics.qualificationTier,
          resolvedForecastCount: metrics.resolvedCount,
          unresolvedForecastCount: metrics.unresolvedCount,
          brierScore: metrics.brierScore,
          calibrationError: metrics.calibrationError,
          accuracy: metrics.accuracy,
          directionalAccuracy: metrics.directionalAccuracy,
          meanAbsoluteError: metrics.meanAbsoluteError,
          meanAbsolutePercentageError: metrics.meanAbsolutePercentageError,
          invalidationRate: metrics.invalidationRate,
          avgConfidence: metrics.avgConfidence,
          confidenceIntervalLow: metrics.confidenceInterval95.low,
          confidenceIntervalHigh: metrics.confidenceInterval95.high,
          explanation: metrics.explanation,
          updatedAt: new Date(),
        })
        .where(eq(reputationScores.id, existing[0]!.id));
    }

    // Store per-category breakdown
    const categories = new Set(resolvedObs.map((r) => r.category));
    for (const cat of categories) {
      const catObs = resolvedObs.filter((r) => r.category === cat);
      const catMetrics = computeReputationMetrics(catObs, 0);
      const existingCat = await db
        .select()
        .from(performanceMetrics)
        .where(
          and(
            eq(performanceMetrics.subjectType, 'user'),
            eq(performanceMetrics.subjectId, userId),
            eq(performanceMetrics.category, cat),
            eq(performanceMetrics.horizonBucket, 'all'),
            eq(performanceMetrics.period, 'lifetime')
          )
        );
      if (existingCat.length === 0) {
        await db.insert(performanceMetrics).values({
          subjectType: 'user',
          subjectId: userId,
          category: cat,
          horizonBucket: 'all',
          period: 'lifetime',
          sampleSize: catMetrics.resolvedCount,
          brierScore: catMetrics.brierScore,
          calibrationError: catMetrics.calibrationError,
          accuracy: catMetrics.accuracy,
          mae: catMetrics.meanAbsoluteError,
          mape: catMetrics.meanAbsolutePercentageError,
          calibrationBuckets: catMetrics.calibrationBuckets as unknown as Record<string, unknown>[],
          scoreVersion: catMetrics.scoreVersion,
        });
      } else {
        await db
          .update(performanceMetrics)
          .set({
            sampleSize: catMetrics.resolvedCount,
            brierScore: catMetrics.brierScore,
            calibrationError: catMetrics.calibrationError,
            accuracy: catMetrics.accuracy,
            mae: catMetrics.meanAbsoluteError,
            mape: catMetrics.meanAbsolutePercentageError,
            calibrationBuckets: catMetrics.calibrationBuckets as unknown as Record<string, unknown>[],
            updatedAt: new Date(),
          })
          .where(eq(performanceMetrics.id, existingCat[0]!.id));
      }
    }

    const { hashHex } = hashCanonicalObject({ userId, resolvedObs });
    await db.insert(scoreCalculations).values({
      subjectType: 'user',
      subjectId: userId,
      scoreVersion: metrics.scoreVersion,
      inputsHash: hashHex,
      outputScore: metrics.credibilityScore,
      breakdown: metrics as unknown as Record<string, unknown>,
    });

    return metrics;
  }

  public async rebuildRankings(): Promise<number> {
    const db = getDb();
    const scores = await db.select().from(reputationScores);
    const eligible = scores
      .filter((s) => s.resolvedForecastCount > 0 && s.credibilityScore !== null)
      .sort((a, b) => (b.credibilityScore ?? 0) - (a.credibilityScore ?? 0));

    await db.delete(rankings);
    let rank = 0;
    for (const row of eligible) {
      const subjectId = row.userId ?? row.analystId;
      if (!subjectId) continue;
      rank += 1;
      await db.insert(rankings).values({
        boardType: row.subjectType === 'analyst' ? 'ai_analysts' : 'researchers',
        category: 'overall',
        period: 'lifetime',
        subjectId,
        rank,
        credibilityScore: row.credibilityScore,
        brierScore: row.brierScore,
        sampleSize: row.resolvedForecastCount,
        qualificationTier: row.qualificationTier,
      });
    }
    return rank;
  }
}
