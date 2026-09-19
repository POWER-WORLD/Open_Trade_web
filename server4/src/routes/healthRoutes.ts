import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import prisma from '../database/prisma';
import { envValidation } from '../config/env';

const router = Router();

/**
 * GET /api/health
 * Diagnostic health check — reports live DB connection states and environment configuration.
 * Standardized across all OpenedTrade backend services.
 */
router.get('/health', async (_req: Request, res: Response) => {
  const mongoState = mongoose.connection.readyState;
  const mongoStateMap: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const mongoOk = mongoState === 1;

  let postgresOk = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    postgresOk = true;
  } catch {
    postgresOk = false;
  }

  const health = {
    status: mongoOk && postgresOk ? 'healthy' : 'degraded',
    service: 'server4-admin',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    databases: {
      admin_mongodb: {
        status: mongoStateMap[mongoState] ?? 'unknown',
        healthy: mongoOk,
        cluster: 'opentrade-admin',
        database: 'opentrade_admin_db',
      },
      delivery_neon_postgres: {
        status: postgresOk ? 'connected' : 'disconnected',
        healthy: postgresOk,
        note: 'Prisma pool query verification',
      },
      workforce_mongodb: { status: 'secondary_connection', cluster: 'opentrade-workforce' },
      seller_mongodb: { status: 'secondary_connection', cluster: 'opentrade-seller' },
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
