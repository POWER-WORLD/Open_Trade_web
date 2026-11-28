import pino from 'pino';

import { env } from './env';

export const logger = pino({
  level: env.logLevel,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers["x-internal-service-key"]',
      '*.password',
      '*.passwordHash',
      '*.buyer_password_hash',
      '*.smtpPass',
      '*.jwtSecret',
    ],
    censor: '[REDACTED]',
  },
});
