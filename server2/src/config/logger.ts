import pino from 'pino';

import { env } from './env';

const loggerOptions: pino.LoggerOptions = {
  level: env.nodeEnv === 'production' ? 'info' : 'debug',
};

// Vercel/serverless environments do not support pino-pretty or worker-based transport well.
// We disable pino-pretty if running on Vercel.
const isVercel = !!process.env.VERCEL;

if (env.nodeEnv !== 'production' && !isVercel) {
  loggerOptions.transport = {
    target: 'pino-pretty',
    options: {
      singleLine: true,
      translateTime: 'SYS:standard',
      colorize: true,
    },
  };
}

export const logger = pino(loggerOptions);
