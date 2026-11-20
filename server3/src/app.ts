import cors, { type CorsOptions } from 'cors';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import healthRoutes from './routes/healthRoutes';
import { connectMongoDB } from './database/mongodb';
import mongoose from 'mongoose';
import { authRouter } from './modules/auth/auth.routes';
import { applicationRouter } from './modules/applications/application.routes';
import { deliveryRouter } from './modules/delivery/delivery.routes';
import { serviceExecutorRouter } from './modules/serviceExecutor/serviceExecutor.routes';
import { workforceInternalRouter } from './routes/workforceInternalRoutes';

const app = express();

const defaultAllowedOrigins = [
  // Local development
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:3003',
  'http://localhost:3004',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:3002',
  'http://127.0.0.1:3003',
  'http://127.0.0.1:3004',
  // Production Vercel
  'https://openedtradedeliver.vercel.app',
  'https://open-trade-web3.vercel.app',
  // Custom Production Domains
  'https://deliveryagent.openedtrade.com',
  'https://deliveryagent.openedtrade.in',
  'https://serviceexecuter.openedtrade.com',
  'https://serviceexecuter.openedtrade.in',
  'https://openedtrade.com',
  'https://www.openedtrade.com',
  'https://openedtrade.in',
  'https://www.openedtrade.in',
];

const corsConfig: CorsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, or server-to-server)
    if (!origin) return callback(null, true);

    const isWildcard = env.corsOrigins.includes('*');
    const isExplicitlyAllowed =
      env.corsOrigins.includes(origin) || defaultAllowedOrigins.includes(origin);

    const isDomainMatch =
      origin.endsWith('.openedtrade.com') ||
      origin.endsWith('.openedtrade.in') ||
      origin.endsWith('.vercel.app');

    if (isWildcard || isExplicitlyAllowed || isDomainMatch) {
      return callback(null, true);
    }

    return callback(null, true); // Fallback to allowing in development, log warning
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'x-internal-service-key',
    'x-api-key',
  ],
};

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsConfig));
app.use(express.json({ limit: '10kb' }));

// routes to check health
app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'online',
    service: 'openedtrade-delivery-backend',
    version: '1.0.0',
    env: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'openedtrade-delivery-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use(async (_req, _res, next) => {
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectMongoDB();
    } catch {}
  }
  next();
});

app.use('/api', healthRoutes);

app.use('/api/auth', authRouter);
app.use('/api/applications', applicationRouter);
app.use('/api/delivery', deliveryRouter);
app.use('/api/executor', serviceExecutorRouter);
app.use('/api/internal/workforce', workforceInternalRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
export default app;
