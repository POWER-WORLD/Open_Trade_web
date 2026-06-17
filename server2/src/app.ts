import cors, { type CorsOptions } from 'cors';
import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';

import { env } from './config/env';
import { logger } from './config/logger';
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

const app = express();
app.set('trust proxy', 1);

const corsConfig: CorsOptions = env.corsOrigins.includes('*')
  ? {}
  : {
      origin: env.corsOrigins,
      credentials: true,
    };

app.disable('x-powered-by');
app.use(helmet());
app.use(cors(corsConfig));
app.use(express.json({ limit: '10kb' }));
app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.headers['x-startup-check'] === '1',
    },
    customLogLevel: (_req, res, error) => {
      if (error || res.statusCode >= 500) {
        return 'error';
      }
      if (res.statusCode >= 400) {
        return 'warn';
      }
      return 'info';
    },
  }),
);

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'server2 is running.',
    data: { status: 'ok' },
    error: null,
  });
});

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running.'
  });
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
