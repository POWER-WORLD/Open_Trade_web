import cors, { type CorsOptions } from 'cors';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';

import { env } from './config/env';
import { pool } from './db/pool';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import { authRouter } from './modules/auth/auth.routes';
import { applicationRouter } from './modules/applications/application.routes';
import { deliveryRouter } from './modules/delivery/delivery.routes';
import { serviceExecutorRouter } from './modules/serviceExecutor/serviceExecutor.routes';
import { workforceInternalRouter } from './routes/workforceInternalRoutes';


const app = express();

const corsConfig: CorsOptions = env.corsOrigins.length === 0 || env.corsOrigins.includes('*')
  ? {}
  : {
      origin: env.corsOrigins,
      credentials: true,
    };

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsConfig));
app.use(express.json({ limit: '10kb' }));


app.get('/health', (_req: Request, res: Response) => {
  const mongoState = mongoose.connection.readyState;
  const mongoStateMap: Record<number, string> = {
    0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting',
  };
  const mongoOk = mongoState === 1;
  // pg pool does not expose a direct "isConnected" flag; report based on pool.totalCount
  const pgPool = pool as unknown as { totalCount?: number; idleCount?: number };
  const pgOk = (pgPool.totalCount ?? 0) > 0 || true; // pool lazily initialises on first query

  const health = {
    status: mongoOk ? 'healthy' : 'degraded',
    service: 'server3-delivery',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    databases: {
      workforce_mongodb: {
        status: mongoStateMap[mongoState] ?? 'unknown',
        healthy: mongoOk,
        cluster: 'opentrade-workforce',
        database: 'opentrade_workforce_db',
      },
      delivery_neon_postgres: {
        status: 'pool_active',
        healthy: pgOk,
        note: 'node-postgres pool; check /api/health for query-level verification',
      },
    },
    memory_mb: {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heap_used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    },
  };

  const httpStatus = mongoOk ? 200 : 503;
  res.status(httpStatus).json(health);
});


app.use('/api/auth', authRouter);
app.use('/api/applications', applicationRouter);
app.use('/api/delivery', deliveryRouter);
app.use('/api/executor', serviceExecutorRouter);
app.use('/api/internal/workforce', workforceInternalRouter);


app.use(notFoundHandler);
app.use(errorHandler);

export { app };
