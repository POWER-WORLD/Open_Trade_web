import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch { }

import http from 'node:http';
import mongoose from 'mongoose';
import app, { setDbConnectedState } from './app.js';
import { env } from './config/env.js';
import { pgPool, testPostgresConnection } from './config/postgres.js';
import { connectMongo } from './config/mongo.js';
import { initializeSchema } from './database/initSchema.js';
import { initializeCommunicationSocket } from './modules/communication/communication.socket.js';
import { closeCache } from './utils/cacheService.js';

let httpServer = null;
let ioInstance = null;
let isShuttingDown = false;

const bootstrap = async () => {
  let mongoConnected = false;
  let postgresConnected = false;
  let schemaInitialized = false;
  let lastError = null;

  const [mongoResult, pgResult] = await Promise.allSettled([
    connectMongo(),
    testPostgresConnection(3, 1500)
  ]);

  if (mongoResult.status === 'fulfilled') {
    mongoConnected = true;
  } else {
    lastError = mongoResult.reason;
  }

  if (pgResult.status === 'fulfilled') {
    postgresConnected = Boolean(pgResult.value);
  } else if (!lastError) {
    lastError = pgResult.reason;
  }

  try {
    if (postgresConnected) {
      await initializeSchema();
      schemaInitialized = true;
    }
  } catch (err) {
    if (!lastError) lastError = err;
  }

  setDbConnectedState(mongoConnected && postgresConnected, schemaInitialized);

  httpServer = http.createServer(app);
  ioInstance = await initializeCommunicationSocket(httpServer);

  httpServer.listen(env.port, () => {
    console.info(`[Server1] Running on port: ${env.port}`);
    console.info(`[Server1] MongoDB connected: ${mongoConnected ? 'Yes' : 'No'}`);
    console.info(`[Server1] PostgreSQL connected: ${postgresConnected ? 'Yes' : 'No'}`);
    if (lastError) {
      console.error(`[Server1] Startup error: ${lastError.message || lastError}`);
      console.error('[Server1] Full error details:', lastError);
    }
  });
};

const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`[Server1] Received ${signal}, draining connections...`);

  const forceTimer = setTimeout(() => {
    console.warn('[Server1] Graceful shutdown timed out, forcing exit.');
    process.exit(1);
  }, 10000);
  if (typeof forceTimer.unref === 'function') {
    forceTimer.unref();
  }

  await Promise.allSettled([
    new Promise((resolve) => {
      if (!ioInstance || typeof ioInstance.close !== 'function') return resolve();
      ioInstance.close(() => resolve());
    }),
    new Promise((resolve) => {
      if (!httpServer) return resolve();
      httpServer.close(() => resolve());
    })
  ]);

  await Promise.allSettled([
    typeof pgPool?.end === 'function' ? pgPool.end() : Promise.resolve(),
    mongoose.connection?.readyState !== 0 ? mongoose.connection.close() : Promise.resolve(),
    closeCache()
  ]);

  clearTimeout(forceTimer);
  process.exit(0);
};

bootstrap().catch((err) => {
  console.error(`[Server1] Bootstrap failed: ${err?.message || err}`);
  console.error('[Server1] Full error details:', err);
  process.exit(1);
});

process.on('SIGINT', () => {
  void gracefulShutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void gracefulShutdown('SIGTERM');
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});
