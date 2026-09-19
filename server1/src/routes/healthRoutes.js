import { Router } from 'express';
import mongoose from 'mongoose';
import { isPostgresConnected } from '../config/postgres.js';
import { envValidation } from '../config/env.js';

const router = Router();

/**
 * GET /api/health
 * Diagnostic health check — reports live DB connection states and environment configuration.
 */
router.get('/health', (req, res) => {
  const mongoState = mongoose.connection.readyState;
  // Mongoose readyState: 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const mongoStateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

  const health = {
    status: mongoState === 1 ? 'healthy' : 'degraded',
    service: 'server1-seller',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    databases: {
      seller_mongodb: {
        status: mongoStateMap[mongoState] ?? 'unknown',
        healthy: mongoState === 1,
        cluster: 'opentrade-seller',
        database: 'opentrade_seller_db',
      },
      seller_neon_postgres: {
        status: isPostgresConnected() ? 'connected' : 'disconnected',
        healthy: isPostgresConnected(),
        note: 'Pool-based; check logs for query-level errors',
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

