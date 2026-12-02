import type { Server } from 'node:http';
import { env } from './config/env';
import express from 'express';
import cors, { type CorsOptions } from 'cors';
import helmet from 'helmet';
import {
  closeMongoConnections,
  connectMongoDB,
  connectSellerMongoDB,
  connectWorkforceMongoDB,
} from './database/mongodb';
import prisma from './database/prisma';
import { compressionMiddleware } from './middleware/compression';
import { errorHandler, notFoundHandler } from './middleware/error';
import adminRoutes from './routes/adminRoutes';
import workforceRoutes from './routes/workforceRoutes';
import healthRoutes from './routes/healthRoutes';

const app = express();
const PORT = env.PORT;

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());

const allowedOrigins = (env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o: string) => o.trim())
  .filter(Boolean);

const corsConfig: CorsOptions =
  allowedOrigins.length === 0 || allowedOrigins.includes('*')
    ? {}
    : {
      origin: (origin, callback) => {
        // Allow non-browser requests (server-to-server, curl, mobile)
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) return callback(null, true);

        // In non-production, allow any localhost origin
        if (
          env.NODE_ENV !== 'production' &&
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
        ) {
          return callback(null, true);
        }

        return callback(new Error('CORS not allowed'));
      },
      credentials: true,
    };

app.use(cors(corsConfig));
app.use(compressionMiddleware());
app.use(express.json({ limit: '1mb' }));

// Health check routes
app.get('/', (_req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'openedtrade-admin-backend',
    version: '1.0.0',
    env: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'openedtrade-admin-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', healthRoutes);
app.use('/admin', adminRoutes);
app.use('/admin', workforceRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

let httpServer: Server | null = null;
let shuttingDown = false;

export const shutdownServer = async (signal?: string): Promise<void> => {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  if (signal) {
    console.info(`[Server4] Received ${signal}. Shutting down gracefully...`);
  }

  await new Promise<void>((resolve) => {
    if (!httpServer) {
      resolve();
      return;
    }
    httpServer.close(() => resolve());
  });
  httpServer = null;

  await Promise.allSettled([
    closeMongoConnections(),
    prisma.$disconnect(),
  ]);
};

export const startServer = async (): Promise<Server> => {
  let mongoConnected = false;
  let postgresConnected = false;
  let lastError: any = null;

  const [mongoResults, pgResult] = await Promise.allSettled([
    Promise.all([
      connectMongoDB(),
      connectWorkforceMongoDB(),
      connectSellerMongoDB(),
    ]),
    prisma.$connect(),
  ]);

  if (mongoResults.status === 'fulfilled') {
    mongoConnected = true;
  } else {
    lastError = mongoResults.reason;
  }

  if (pgResult.status === 'fulfilled') {
    postgresConnected = true;
  } else if (!lastError) {
    lastError = pgResult.reason;
  }

  httpServer = app.listen(PORT, () => {
    console.info(`[Server4] Running on port: ${PORT}`);
    console.info(`[Server4] MongoDB connected: ${mongoConnected ? 'Yes' : 'No'}`);
    console.info(`[Server4] PostgreSQL connected: ${postgresConnected ? 'Yes' : 'No'}`);
    if (lastError) {
      console.error(`[Server4] Startup error: ${lastError.message || lastError}`);
    }
  });

  return httpServer;
};

if (require.main === module) {
  const handleSignal = (signal: string) => {
    void shutdownServer(signal)
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  };

  process.once('SIGTERM', () => handleSignal('SIGTERM'));
  process.once('SIGINT', () => handleSignal('SIGINT'));

  startServer().catch((err) => {
    console.error(`[Server4] Bootstrap failed: ${err?.message || err}`);
    process.exit(1);
  });
}

export { app };
export default app;
