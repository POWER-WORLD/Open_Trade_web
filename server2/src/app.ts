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
    message: 'Server is running.',
    data: {
      routes: [
        { method: 'GET', path: '/' },
        { method: 'GET', path: '/health' },
        { method: 'POST', path: '/api/auth/signup' },
        { method: 'POST', path: '/api/auth/login' },
        { method: 'POST', path: '/api/auth/refresh-token' },
        { method: 'GET', path: '/api/shops' },
        { method: 'GET', path: '/api/products' },
        { method: 'GET', path: '/api/products/:id' },
        { method: 'GET', path: '/api/services' },
        { method: 'GET', path: '/api/providers' },
        { method: 'GET', path: '/api/profile' },
        { method: 'POST', path: '/api/cart' },
        { method: 'POST', path: '/api/wishlist' },
        { method: 'POST', path: '/api/orders' },
        { method: 'GET', path: '/api/buyer/profile' },
        { method: 'GET', path: '/api/buyer/cart' },
        { method: 'POST', path: '/api/buyer/cart/items' },
        { method: 'PATCH', path: '/api/buyer/cart/items/:itemId' },
        { method: 'DELETE', path: '/api/buyer/cart/items/:itemId' },
        { method: 'GET', path: '/api/buyer/wishlist' },
        { method: 'POST', path: '/api/buyer/wishlist/items' },
        { method: 'DELETE', path: '/api/buyer/wishlist/items/:itemId' },
        { method: 'GET', path: '/api/buyer/watchlist' },
        { method: 'POST', path: '/api/buyer/watchlist/items' },
        { method: 'DELETE', path: '/api/buyer/watchlist/items/:itemId' },
        { method: 'POST', path: '/api/buyer/watchlist/items/:itemId/move-to-cart' },
        { method: 'GET', path: '/api/buyer/addresses' },
        { method: 'POST', path: '/api/buyer/addresses' },
        { method: 'PUT', path: '/api/buyer/addresses/:addressId' },
        { method: 'DELETE', path: '/api/buyer/addresses/:addressId' },
        { method: 'PATCH', path: '/api/buyer/addresses/:addressId/default' },
        { method: 'GET', path: '/api/buyer/orders' },
        { method: 'POST', path: '/api/buyer/orders' },
        { method: 'GET', path: '/api/messages/conversations/:userId' },
        { method: 'GET', path: '/api/messages/:conversationId?page=1&limit=50' },
        { method: 'POST', path: '/api/messages/send' },
        { method: 'PATCH', path: '/api/messages/read/:conversationId' },
        { method: 'PATCH', path: '/api/messages/conversations/:conversationId/preferences' },
        { method: 'DELETE', path: '/api/messages/:conversationId' },
        { method: 'GET', path: '/api/notifications' },
        { method: 'PATCH', path: '/api/notifications/:notificationId/read' },
        { method: 'PATCH', path: '/api/notifications/read-all' },
        { method: 'GET', path: '/api/inquiries' },
        { method: 'POST', path: '/api/inquiries' },
        { method: 'POST', path: '/api/inquiries/:inquiryId/reply' },
        { method: 'PATCH', path: '/api/inquiries/:inquiryId/status' },
        { method: 'PATCH', path: '/api/inquiries/:inquiryId/read' },
      ],
    },
    error: null,
  });
});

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
