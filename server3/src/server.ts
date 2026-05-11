import type { Server } from 'node:http';
import { createServer } from 'node:http';

import { app } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { pool } from './db/pool';

let server: Server | null = null;

async function bootstrap(): Promise<void> {
  await pool.query('SELECT 1');

  server = createServer(app).listen(env.port, () => {
    logger.info(`server3 listening on http://localhost:${env.port}`);
  });
}

async function shutdown(signal: string): Promise<void> {
  logger.info(`${signal} received. Shutting down.`);

  if (server) {
    await new Promise<void>((resolve) => {
      server?.close(() => resolve());
    });
  }

  await pool.end();
  logger.info('Shutdown complete.');
}

process.on('SIGINT', () => {
  void shutdown('SIGINT').finally(() => process.exit(0));
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM').finally(() => process.exit(0));
});

void bootstrap().catch((error) => {
  logger.error({ err: error }, 'Failed to start server3');
  process.exit(1);
});
