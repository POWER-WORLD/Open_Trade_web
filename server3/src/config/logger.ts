import pino from 'pino';
import { env } from './env';

const level = env.nodeEnv === 'test' ? 'silent' : env.nodeEnv === 'production' ? 'warn' : 'info';

export const logger = pino({
  level,
  redact: {
    paths: [
      'authorization',
      'password',
      'token',
      'secret',
      'x-internal-service-key',
      '*.authorization',
      '*.password',
      '*.passwordHash',
      '*.temporaryPassword',
      '*.token',
      '*.secret',
      '*.x-internal-service-key',
      'req.headers.authorization',
      'req.headers["x-internal-service-key"]',
      'req.headers["x-admin-secret"]',
    ],
    censor: '[REDACTED]',
  },
});
