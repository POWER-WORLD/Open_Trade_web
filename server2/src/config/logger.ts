import pino from 'pino';

import { env } from './env';

const loggerOptions: pino.LoggerOptions = {
  level: env.nodeEnv === 'production' ? 'info' : 'debug',
};

// Vercel/serverless environments do not support pino-pretty or worker-based transport well.
// We disable pino-pretty if running on Vercel or if it is not installed.
const isVercel = !!process.env.VERCEL || !!process.env.NOW_REGION || !!process.env.VERCEL_ENV;

if (env.nodeEnv !== 'production' && !isVercel) {
  try {
    require.resolve('pino-pretty');
    loggerOptions.transport = {
      target: 'pino-pretty',
      options: {
        singleLine: true,
        translateTime: 'SYS:standard',
        colorize: true,
      },
    };
  } catch {
    // pino-pretty is not installed or available (e.g. in a production-like or serverless build).
    // Fall back to standard JSON logging.
  }
}

export const logger = pino(loggerOptions);
