import cors, { type CorsOptions } from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';

import { env } from './config/env';

import { connectDatabase, isDatabaseConnected, isPostgresConnected, connectPostgresWithRetry } from './config/db';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware';
import { authRouter } from './modules/auth/auth.routes';
import { buyerRouter } from './modules/buyer/buyer.routes';
import { marketplaceRouter } from './modules/marketplace/marketplace.routes';
import {
  inquiriesRouter,
  messagesRouter,
  notificationsRouter,
} from './modules/messages/messages.index';
import { reviewRouter } from './modules/review/review.routes';
import { internalRouter } from './modules/internal/internal.routes';

import { isOriginAllowed } from './utils/corsHelper';

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = [...env.corsOrigins];

const corsConfig: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || isOriginAllowed(origin, allowedOrigins)) {
      return callback(null, true);
    }

    try {
      const parsedOrigin = new URL(origin);
      const isLocalhost = parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1';
      if (isLocalhost) {
        return callback(null, true);
      }
    } catch {
      // ignore malformed origin and continue to CORS rejection
    }

    if (env.nodeEnv !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      return callback(null, true);
    }

    return callback(new Error('CORS not allowed'));
  },
  credentials: true,
};

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsConfig));
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_req, res) => {
  const mongoState = mongoose.connection.readyState;
  const mongoStateMap: Record<number, string> = {
    0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting',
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
    memory_mb: {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heap_used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
    },
  };

  const httpStatus = health.status === 'healthy' ? 200 : 503;
  res.status(httpStatus).json(health);
});


app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running.'
  });
});

// Lazy database connection for serverless/Vercel environments
app.use(async (_req, _res, next) => {
  if (!isDatabaseConnected()) {
    try {
      await connectDatabase();
    } catch (error) {
      // Connection attempt failed, allow flow to next middleware
    }
  } else if (!isPostgresConnected()) {
    try {
      await connectPostgresWithRetry(2, 1000);
    } catch (error) {
      // Allow flow to next middleware
    }
  }
  next();
});

app.use('/api/internal', internalRouter);
app.use('/api', marketplaceRouter);
app.use('/api/auth', authRouter);
app.use('/api/buyer', buyerRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/inquiries', inquiriesRouter);
app.use('/api', reviewRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
export default app;

