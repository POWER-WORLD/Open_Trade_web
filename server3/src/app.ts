import zlib from 'node:zlib';
import cors, { type CorsOptions } from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { logger } from './config/logger';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import healthRoutes from './routes/healthRoutes';
import { authRouter } from './modules/auth/auth.routes';
import { applicationRouter } from './modules/applications/application.routes';
import { deliveryRouter } from './modules/delivery/delivery.routes';
import { serviceExecutorRouter } from './modules/serviceExecutor/serviceExecutor.routes';
import { workforceInternalRouter } from './routes/workforceInternalRoutes';

const app = express();

const COMPRESSION_THRESHOLD_BYTES = 1024;

function gzipResponseMiddleware(req: Request, res: Response, next: NextFunction): void {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (req.method === 'HEAD' || req.headers['x-no-compression'] || !acceptEncoding.includes('gzip')) {
    next();
    return;
  }

  const originalSend = res.send.bind(res);
  res.send = function compressedSend(body?: any): Response {
    if (res.headersSent || res.getHeader('Content-Encoding')) {
      return originalSend(body);
    }

    const contentType = String(res.getHeader('Content-Type') || '');
    const isCompressible =
      !contentType ||
      contentType.includes('application/json') ||
      contentType.includes('text/');

    const rawPayload =
      typeof body === 'string'
        ? Buffer.from(body, 'utf8')
        : Buffer.isBuffer(body)
          ? body
          : null;

    if (!isCompressible || !rawPayload || rawPayload.byteLength <= COMPRESSION_THRESHOLD_BYTES) {
      return originalSend(body);
    }

    zlib.gzip(rawPayload, { level: zlib.constants.Z_BEST_SPEED }, (err, compressed) => {
      if (res.headersSent) return;
      if (err || !compressed || compressed.byteLength >= rawPayload.byteLength) {
        originalSend(body);
        return;
      }

      res.setHeader('Content-Encoding', 'gzip');
      res.vary('Accept-Encoding');
      res.removeHeader('Content-Length');
      originalSend(compressed);
    });

    return res;
  };

  next();
}

function noStoreCacheMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
}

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

    if (env.nodeEnv === 'production') {
      logger.warn({ origin }, '[CORS] Rejected unrecognized origin in production');
      return callback(null, false);
    }

    logger.warn({ origin }, '[CORS] Allowing unrecognized origin in non-production mode');
    return callback(null, true);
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
app.use(express.json({ limit: '256kb' }));
app.use(gzipResponseMiddleware);

// routes to check health
app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'online',
    service: 'openedtrade-delivery-backend',
    version: '1.0.0',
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

app.use('/api', healthRoutes);

app.use('/api/auth', noStoreCacheMiddleware, authRouter);
app.use('/api/applications', applicationRouter);
app.use('/api/delivery', noStoreCacheMiddleware, deliveryRouter);
app.use('/api/executor', noStoreCacheMiddleware, serviceExecutorRouter);
app.use('/api/internal/workforce', noStoreCacheMiddleware, workforceInternalRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export { app };
export default app;
