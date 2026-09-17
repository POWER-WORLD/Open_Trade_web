import { Router } from 'express';
import mongoose from 'mongoose';
import { isPostgresConnected } from '../config/postgres.js';

const router = Router();

/**
 * GET /api/health
 * Diagnostic health check — reports live DB connection states.
 * M-6 fix: Provides platform-wide visibility into DB endpoint health.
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
    memory_mb: {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heap_used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    },
  };

  const httpStatus = health.status === 'healthy' ? 200 : 503;
  res.status(httpStatus).json(health);
});

export default router;

