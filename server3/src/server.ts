import type { Server } from 'node:http';
import { createServer } from 'node:http';

import { app } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { pool, query } from './db/pool';
import { connectMongoDB } from './database/mongodb';
import mongoose from 'mongoose';

let server: Server | null = null;
let isShuttingDown = false;

async function bootstrap(): Promise<void> {
  let mongoConnected = false;
  let postgresConnected = false;
  let lastError: any = null;

  try {
    await connectMongoDB();
    mongoConnected = true;
  } catch (err) {
    lastError = err;
  }

  try {
    const res = await query('SELECT 1');
    postgresConnected = Array.isArray(res) && res.length > 0;
  } catch (err) {
    if (!lastError) lastError = err;
  }

  server = createServer(app).listen(env.port, () => {
    console.info(`[Server3] Running on port: ${env.port}`);
    console.info(`[Server3] MongoDB connected: ${mongoConnected ? 'Yes' : 'No'}`);
    console.info(`[Server3] PostgreSQL connected: ${postgresConnected ? 'Yes' : 'No'}`);
    if (lastError) {
      logger.error({ err: lastError?.message || lastError }, '[Server3] Startup connection warning');
    }
  });
}

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  const forceTimer = setTimeout(() => {
    logger.error({ signal }, '[Server3] Forced exit after 10s shutdown timeout');
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  try {
    if (server) {
      await new Promise<void>((resolve) => {
        server?.close(() => resolve());
      });
    }

    await pool.end().catch((err) => {
      logger.warn({ err: err?.message }, '[Server3] Error closing PostgreSQL pool');
    });

    await mongoose.disconnect().catch((err) => {
      logger.warn({ err: err?.message }, '[Server3] Error disconnecting MongoDB');
    });
  } finally {
    clearTimeout(forceTimer);
  }
}

process.on('SIGINT', () => {
  void shutdown('SIGINT').finally(() => process.exit(0));
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM').finally(() => process.exit(0));
});

void bootstrap().catch((err) => {
  console.error(`[Server3] Bootstrap failed: ${err?.message || err}`);
  console.error('[Server3] Full error details:', err);
  process.exit(1);
});
