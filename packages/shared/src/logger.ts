import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'warn' : 'info'),
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers["x-api-key"]',
      'req.headers["x-cg-pro-api-key"]',
      '*.apiKey',
      '*.secret',
      '*.password',
      '*.passwordHash',
      '*.privateKey',
      '*.COINGECKO_API_KEY',
      '*.GROQ_API_KEY',
    ],
    censor: '[REDACTED]',
  },
  base: { service: 'scry' },
});

export function createLogger(module: string) {
  return logger.child({ module });
}
