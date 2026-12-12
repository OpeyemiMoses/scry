import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import {
  createLogger,
  loadEnv,
  optionalEnv,
  signWebhookPayload,
} from '@scry/shared';
import {
  getDb,
  eq,
  and,
  lte,
  forecasts,
  jobRecords,
  webhooks,
  webhookDeliveries,
  alerts,
  alertConditions,
  notifications,
} from '@scry/database';
import { ResearchOrchestrator } from '@scry/research';
import { OutcomeEvaluationEngine } from '@scry/evaluation';
import { ReputationService } from '@scry/reputation';
import { CoinGeckoService } from '@scry/market-data';

const log = createLogger('worker');

export const QUEUE_NAMES = {
  RESEARCH: 'scry-research',
  EVALUATION: 'scry-evaluation',
  REPUTATION: 'scry-reputation',
  WEBHOOKS: 'scry-webhooks',
  ALERTS: 'scry-alerts',
} as const;

export function createRedisConnection() {
  loadEnv();
  const url = optionalEnv('REDIS_URL', 'redis://localhost:6379');
  return new Redis(url, { maxRetriesPerRequest: null, enableReadyCheck: false });
}

export function createQueues(connection = createRedisConnection()) {
  return {
    research: new Queue(QUEUE_NAMES.RESEARCH, { connection }),
    evaluation: new Queue(QUEUE_NAMES.EVALUATION, { connection }),
    reputation: new Queue(QUEUE_NAMES.REPUTATION, { connection }),
    webhooks: new Queue(QUEUE_NAMES.WEBHOOKS, { connection }),
    alerts: new Queue(QUEUE_NAMES.ALERTS, { connection }),
  };
}

export async function dispatchWebhookEvent(eventType: string, payload: Record<string, unknown>) {
  const db = getDb();
  const hooks = await db.select().from(webhooks).where(eq(webhooks.isActive, true));
  const matching = hooks.filter((h) => h.events.includes(eventType) || h.events.includes('*'));
  if (matching.length === 0) return;

  const queues = createQueues();
  for (const hook of matching) {
    await queues.webhooks.add(
      eventType,
      { webhookId: hook.id, url: hook.url, secret: hook.signingSecretEncrypted, eventType, payload },
      { attempts: 3, backoff: { type: 'exponential', delay: 2000 } }
    );
  }
}

export function startWorkers() {
  const connection = createRedisConnection();
  const orchestrator = new ResearchOrchestrator();
  const evaluator = new OutcomeEvaluationEngine();
  const reputation = new ReputationService();
  const cg = new CoinGeckoService();
  const db = getDb();

  const researchWorker = new Worker(
    QUEUE_NAMES.RESEARCH,
    async (job) => {
      const { inquiryId, runId } = job.data as { inquiryId: string; runId?: string };
      log.info({ jobId: job.id, inquiryId, runId }, 'Starting research council job');
      await db
        .insert(jobRecords)
        .values({
          queueName: QUEUE_NAMES.RESEARCH,
          jobName: job.name,
          idempotencyKey: `research:${runId || inquiryId}:${job.id}`,
          status: 'running',
          payload: job.data,
        })
        .onConflictDoNothing();

      const res = await orchestrator.executeInquiryRun(inquiryId, runId);
      await dispatchWebhookEvent('research.completed', { inquiryId, ...res });
      return res;
    },
    { connection, concurrency: 3 }
  );

  const evaluationWorker = new Worker(
    QUEUE_NAMES.EVALUATION,
    async (job) => {
      const { forecastId, force } = job.data as { forecastId?: string; force?: boolean };
      if (forecastId) {
        const res = await evaluator.evaluateForecastById(forecastId, { force });
        const [fc] = await db.select().from(forecasts).where(eq(forecasts.id, forecastId));
        if (fc) {
          await reputation.recalculateForResearcher(fc.authorUserId);
          await reputation.rebuildRankings();
          await db.insert(notifications).values({
            userId: fc.authorUserId,
            type: 'forecast_resolved',
            title: `Forecast resolved: ${res.output.result}`,
            body: res.output.explanation,
            metadata: { forecastId, result: res.output.result, brierScore: res.output.brierScore },
            dedupeKey: `fc_resolved:${forecastId}`,
          });
        }
        await dispatchWebhookEvent('forecast.resolved', { forecastId, result: res.output.result });
        return res.output;
      }

      // Sweep all due published forecasts
      const due = await db
        .select()
        .from(forecasts)
        .where(and(eq(forecasts.status, 'published'), lte(forecasts.resolutionAt, new Date())));
      let count = 0;
      for (const fc of due) {
        try {
          await evaluator.evaluateForecastById(fc.id);
          await reputation.recalculateForResearcher(fc.authorUserId);
          count += 1;
        } catch (err) {
          log.warn({ forecastId: fc.id, err: (err as Error).message }, 'Scheduled evaluation skipped/failed');
        }
      }
      if (count > 0) await reputation.rebuildRankings();
      return { evaluatedCount: count };
    },
    { connection, concurrency: 4 }
  );

  const reputationWorker = new Worker(
    QUEUE_NAMES.REPUTATION,
    async (job) => {
      const { userId } = job.data as { userId?: string };
      if (userId) await reputation.recalculateForResearcher(userId);
      const ranked = await reputation.rebuildRankings();
      return { ranked };
    },
    { connection, concurrency: 2 }
  );

  const webhookWorker = new Worker(
    QUEUE_NAMES.WEBHOOKS,
    async (job) => {
      const { webhookId, url, secret, eventType, payload } = job.data as {
        webhookId: string;
        url: string;
        secret: string;
        eventType: string;
        payload: Record<string, unknown>;
      };
      const bodyStr = JSON.stringify({ event: eventType, timestamp: new Date().toISOString(), data: payload });
      const ts = Math.floor(Date.now() / 1000);
      const sig = signWebhookPayload(bodyStr, secret, ts);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Scry-Signature': sig,
          'X-Scry-Event': eventType,
        },
        body: bodyStr,
        signal: AbortSignal.timeout(10_000),
      });
      const respText = await res.text().catch(() => '');
      await db.insert(webhookDeliveries).values({
        webhookId,
        eventType,
        payload,
        responseStatus: res.status,
        responseBody: respText.slice(0, 1000),
        attemptCount: job.attemptsMade + 1,
        status: res.ok ? 'delivered' : 'failed',
        deliveredAt: res.ok ? new Date() : null,
      });
      if (!res.ok) throw new Error(`Webhook target returned HTTP ${res.status}`);
      return { status: res.status };
    },
    { connection, concurrency: 5 }
  );

  const alertWorker = new Worker(
    QUEUE_NAMES.ALERTS,
    async () => {
      const activeAlerts = await db.select().from(alerts).where(eq(alerts.isActive, true));
      let triggered = 0;
      for (const alert of activeAlerts) {
        if (alert.targetType !== 'asset') continue;
        const [cond] = await db.select().from(alertConditions).where(eq(alertConditions.alertId, alert.id));
        if (!cond) continue;
        try {
          const priceRes = await cg.getSimplePrice(alert.targetId);
          const price = priceRes.data[alert.targetId]?.usd;
          const threshold = Number(cond.condition.thresholdUsd);
          if (typeof price !== 'number' || !Number.isFinite(threshold)) continue;
          const hit =
            (alert.alertType === 'price_above' && price >= threshold) ||
            (alert.alertType === 'price_below' && price <= threshold);
          if (hit) {
            await db.insert(notifications).values({
              userId: alert.userId,
              type: alert.alertType,
              title: `Alert triggered for ${alert.targetId}`,
              body: `Live CoinGecko price $${price} met condition ${alert.alertType} $${threshold}.`,
              metadata: { alertId: alert.id, price, threshold },
            });
            await db.update(alerts).set({ lastTriggeredAt: new Date() }).where(eq(alerts.id, alert.id));
            triggered += 1;
          }
        } catch (err) {
          log.warn({ alertId: alert.id, err: (err as Error).message }, 'Alert check skipped');
        }
      }
      return { checked: activeAlerts.length, triggered };
    },
    { connection, concurrency: 2 }
  );

  // Schedule repeating evaluation sweep (every 60s) & alert checks (every 2m)
  const queues = createQueues(connection);
  void queues.evaluation.add('sweep-due-forecasts', {}, { repeat: { every: 60_000 }, jobId: 'repeat-eval-sweep' });
  void queues.alerts.add('sweep-active-alerts', {}, { repeat: { every: 120_000 }, jobId: 'repeat-alert-sweep' });

  log.info('Scry BullMQ workers started across all 5 queues.');

  return {
    queues,
    workers: [researchWorker, evaluationWorker, reputationWorker, webhookWorker, alertWorker],
    close: async () => {
      await Promise.all([
        researchWorker.close(),
        evaluationWorker.close(),
        reputationWorker.close(),
        webhookWorker.close(),
        alertWorker.close(),
      ]);
      await cg.close();
      await connection.quit();
    },
  };
}

// Run standalone if invoked directly
if (process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js')) {
  startWorkers();
}
