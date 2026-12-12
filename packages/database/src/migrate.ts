import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createLogger, loadEnv } from '@scry/shared';
import { getDb, closeDb } from './client.js';

const log = createLogger('db-migrate');

async function runMigrations() {
  loadEnv();
  const db = getDb();
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const migrationsFolder = path.resolve(__dirname, '../drizzle');
  log.info({ migrationsFolder }, 'Applying PostgreSQL migrations to Railway database...');
  await migrate(db, { migrationsFolder });
  log.info('All PostgreSQL migrations applied cleanly.');
}

runMigrations()
  .then(() => closeDb())
  .catch((err) => {
    log.error({ err }, 'Migration failed');
    process.exit(1);
  });
