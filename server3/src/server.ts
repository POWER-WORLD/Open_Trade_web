import type { Server } from 'node:http';
import { createServer } from 'node:http';

import { app } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { pool } from './db/pool';
import { connectMongoDB } from './database/mongodb';
import mongoose from 'mongoose';

let server: Server | null = null;

async function bootstrap(): Promise<void> {
  // Ensure Postgres and MongoDB are reachable before starting
  await connectMongoDB();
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
  try {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected');
  } catch (err) {
    logger.warn({ err }, 'Failed to disconnect MongoDB');
  }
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
