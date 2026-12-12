import { createLogger, loadEnv, optionalEnv } from '@scry/shared';
import { createApiServer } from './server.js';

const log = createLogger('api-main');

async function main() {
  loadEnv();
  const port = Number(optionalEnv('PORT', optionalEnv('API_PORT', '4000')));
  const host = optionalEnv('HOST', '0.0.0.0');
  const app = await createApiServer();
  await app.listen({ port, host });
  log.info({ port, host }, 'Scry API server listening');
}

main().catch((err) => {
  log.error({ err }, 'Failed to start Scry API server');
  process.exit(1);
});
