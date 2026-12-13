import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { loadEnv, requireEnv } from '@scry/shared';
import * as schema from './schema/index.js';

const { Pool } = pg;

let poolInstance: pg.Pool | null = null;
let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getPool(): pg.Pool {
  if (!poolInstance) {
    loadEnv();
    const connectionString = requireEnv('DATABASE_URL');
    poolInstance = new Pool({
      connectionString,
      max: 20,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
      ssl: connectionString.includes('railway') || connectionString.includes('rlwy.net')
        ? { rejectUnauthorized: false }
        : undefined,
    });
    poolInstance.on('error', (err) => {
      console.error('[scry-db] Idle PostgreSQL client error:', err.message);
    });
  }
  return poolInstance;
}

export function getDb() {
  if (!dbInstance) {
    dbInstance = drizzle(getPool(), { schema });
  }
  return dbInstance;
}

export async function closeDb(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
    dbInstance = null;
  }
}

export type ScryDb = ReturnType<typeof getDb>;
