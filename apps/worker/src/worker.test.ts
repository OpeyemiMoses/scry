import { describe, it, expect } from 'vitest';
import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { loadEnv, requireEnv } from '@scry/shared';

describe('Scry Live Railway Redis & BullMQ Queue Verification', () => {
  it('connects to Railway Redis, enqueues and verifies a BullMQ job cleanly', async () => {
    loadEnv();
    const redis = new Redis(requireEnv('REDIS_URL'), { maxRetriesPerRequest: null, enableReadyCheck: false });
    const pong = await redis.ping();
    expect(pong).toBe('PONG');

    const queue = new Queue('scry-healthcheck', { connection: redis });
    const job = await queue.add('ping', { ts: Date.now() }, { removeOnComplete: true, removeOnFail: true });
    expect(job.id).toBeTruthy();
    await job.remove();
    await queue.close();
    await redis.quit();
  });
});
