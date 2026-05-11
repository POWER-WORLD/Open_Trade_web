import pino from 'pino';

import { env } from './env';

const loggerOptions: pino.LoggerOptions = {
  level: env.nodeEnv === 'production' ? 'info' : 'debug',
};

if (env.nodeEnv !== 'production') {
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
