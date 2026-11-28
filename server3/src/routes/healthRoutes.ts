import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { pool } from '../db/pool';
import { envValidation } from '../config/env';
import { databaseConfig } from '../config/database.config';
import { connectMongoDB } from '../database/mongodb';

const router = Router();

/**
 * GET /api/health
 * Diagnostic health check — reports live DB connection states and environment configuration.
 * Standardized across all OpenedTrade backend services.
 */
router.get('/health', async (_req: Request, res: Response) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectMongoDB();
    } catch {}
  }
  const mongoState = mongoose.connection.readyState;
  // Mongoose readyState: 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const mongoStateMap: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const mongoOk = mongoState === 1;

  let postgresOk = false;
  try {
    const client = await pool.connect();
    try {
      await client.query('SELECT 1');
      postgresOk = true;
    } finally {
      client.release();
    }
  } catch {
    postgresOk = false;
  }

  const health = {
    status: mongoOk && postgresOk ? 'healthy' : 'degraded',
    service: 'server3-delivery',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    databases: {
      workforce_mongodb: {
        status: mongoStateMap[mongoState] ?? 'unknown',
        healthy: mongoOk,
        cluster: databaseConfig.mongo.clusterName,
        database: databaseConfig.mongo.databaseName,
      },
      delivery_neon_postgres: {
        status: postgresOk ? 'connected' : 'disconnected',
        healthy: postgresOk,
        note: 'node-postgres pool; pool query verification',
      },
    },
    environment: {
      valid: envValidation.isValid,
      warnings: envValidation.issues.length > 0 ? envValidation.issues : undefined,
    },
    memory_mb: {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heap_used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    },
  };

  const httpStatus = health.status === 'healthy' ? 200 : 503;
  res.status(httpStatus).json(health);
});

export default router;
export { router as healthRouter };
