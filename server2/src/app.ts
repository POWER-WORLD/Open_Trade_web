import cors, { type CorsOptions } from 'cors';
import express from 'express';
import helmet from 'helmet';

import { env } from './config/env';

import { isMongoConnected, isPostgresConnected, connectMongoWithRetry, connectPostgresWithRetry } from './config/db';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware';
import healthRoutes from './routes/healthRoutes';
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

const defaultAllowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
  'http://localhost:3004',
  'https://openedtrade.com',
  'https://www.openedtrade.com',
  'https://openedtrade.in',
  'https://www.openedtrade.in',
  'https://openedtrade.vercel.app',
  'https://open-trade-web2.vercel.app',
  'https://*.vercel.app',
];

const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...env.corsOrigins])];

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

// routes to check health
app.get('/', (_req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'openedtrade-buyer-backend',
    version: '1.0.0',
    env: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'openedtrade-buyer-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', healthRoutes);

// Lazy database reconnect — MongoDB and PostgreSQL tracked independently.
// A failing Neon Postgres cold-start MUST NOT block the MongoDB marketplace catalog.
app.use(async (req, _res, next) => {
  if (req.path === '/' || req.path === '/health' || req.path === '/api/health') {
    return next();
  }

  // MongoDB: drives the marketplace catalog — always attempt reconnect independently
  if (!isMongoConnected()) {
    try {
      await connectMongoWithRetry(2, 500);
    } catch {
      // Silently continue; marketplace.service will handle the !db guard
    }
  }

  // PostgreSQL: drives buyer auth, cart, orders — reconnect independently
  if (!isPostgresConnected()) {
    try {
      await connectPostgresWithRetry(2, 1000);
    } catch {
      // Silently continue; per-route handlers will respond with errors as needed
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

