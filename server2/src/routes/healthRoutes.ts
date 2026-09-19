import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isPostgresConnected } from '../config/db';
import { envValidation } from '../config/env';

const router = Router();

/**
 * GET /api/health
 * Diagnostic health check — reports live DB connection states and environment configuration.
 * Mirrors implementation pattern from server1 for cross-service observability.
 */
router.get('/health', (_req: Request, res: Response) => {
  const mongoState = mongoose.connection.readyState;
  // Mongoose readyState: 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const mongoStateMap: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const mongoOk = mongoState === 1;
  const postgresOk = isPostgresConnected();

  const health = {
    status: mongoOk && postgresOk ? 'healthy' : 'degraded',
    service: 'server2-buyer',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    databases: {
      buyer_mongodb: {
        status: mongoStateMap[mongoState] ?? 'unknown',
        healthy: mongoOk,
        cluster: 'openedtrade-buyer',
        database: 'opentrade_buyer_db',
      },
      buyer_neon_postgres: {
        status: postgresOk ? 'connected' : 'disconnected',
        healthy: postgresOk,
        note: 'Prisma-managed connection pool',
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
