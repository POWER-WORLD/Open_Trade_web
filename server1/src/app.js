import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import { env } from './config/env.js';
import { isOriginAllowed } from './shared/utils/corsHelper.js';
import { testPostgresConnection } from './config/postgres.js';
import { connectMongo } from './config/mongo.js';
import { initializeSchema } from './database/initSchema.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import portfolioRoutes from './routes/portfolioRoutes.js';
import shopRoutes from './routes/shopRoutes.js';
import sellerCompatRoutes from './routes/sellerCompatRoutes.js';
import businessDetailsRoutes from './routes/businessDetailsRoutes.js';
import sellerOrderRoutes from './routes/sellerOrderRoutes.js';
import sellerBookingRoutes from './routes/sellerBookingRoutes.js';
import financialRoutes from './routes/financialRoutes.js';
import sellerInternalRoutes from './routes/sellerInternalRoutes.js';
import sellerDashboardRoutes from './routes/sellerDashboardRoutes.js';
import sellerWorkforceRoutes from './routes/sellerWorkforceRoutes.js';
import productRoutes from './modules/product/product.routes.js';
import servicesRoutes from './modules/services/services.routes.js';
import priceInventoryManagementRoutes from './modules/priceInventoryManagement/priceInventoryManagement.index.js';
import skuManagementRoutes from './modules/skuManagement/skuManagement.index.js';
import pricePoliciesManagementRoutes from './modules/pricePoliciesManagement/pricePoliciesManagement.index.js';
import reviewsRatingsRoutes from './modules/reviewsRatings/reviewsRatings.index.js';
import promotionsRoutes from './modules/promotions/promotions.index.js';
import shippingRoutes from './modules/shipping/shipping.index.js';

import {
  inquiriesRoutes,
  messagesRoutes,
  notificationsRoutes
} from './modules/communication/communication.index.js';
import { errorHandler, notFoundHandler } from './shared/middleware/errorHandler.js';

const app = express();

const allowedOrigins = [...(env.allowedOrigins || [])];

app.use(helmet());
app.use(
  cors({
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
    credentials: true
  })
);
app.use(express.json({ limit: '3mb' }));


// Database connection and schema initialization middleware for Vercel/serverless environments
let dbConnected = false;
let schemaInitialized = false;
let dbConnectPromise = null;

export const setDbConnectedState = (connected, schemaInit) => {
  dbConnected = connected;
  schemaInitialized = schemaInit;
};

const initializeDatabases = async () => {
  try {
    await connectMongo();
  } catch (mongoError) {
    console.warn('[MongoDB] Connection warning:', mongoError.message);
  }

  try {
    const pgSuccess = await testPostgresConnection();
    if (pgSuccess && !schemaInitialized) {
      await initializeSchema();
      schemaInitialized = true;
    }
  } catch (pgError) {
    console.warn('[PostgreSQL] Optional connection warning:', pgError.message);
  }
  dbConnected = true;
};

app.use(async (req, res, next) => {
  if (req.path === '/' || req.path === '/health' || req.path === '/api/health') {
    return next();
  }

  if (!dbConnected) {
    if (!dbConnectPromise) {
      dbConnectPromise = initializeDatabases().catch((error) => {
        dbConnectPromise = null;
        console.warn('[Database] Initial connection attempt failed:', error.message);
      });
    }
    try {
      await dbConnectPromise;
    } catch {}
  }
  next();
});

// routes to check health
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    service: 'openedtrade-seller-backend',
    version: '1.0.0',
    env: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'openedtrade-seller-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/shop', shopRoutes);
app.use('/api/business-details', businessDetailsRoutes);
app.use('/api/seller', sellerCompatRoutes);
app.use('/api/products', productRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/price-inventory-management', priceInventoryManagementRoutes);
app.use('/api/sku-management', skuManagementRoutes);
app.use('/api/price-policies-management', pricePoliciesManagementRoutes);
app.use('/api/reviews-ratings', reviewsRatingsRoutes);
app.use('/api/promotions', promotionsRoutes);
app.use('/api/shipping', shippingRoutes);

app.use('/api/messages', messagesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/inquiries', inquiriesRoutes);
app.use('/api/seller/orders', sellerOrderRoutes);
app.use('/api/seller/bookings', sellerBookingRoutes);
app.use('/api/financial', financialRoutes);
app.use('/api/seller/dashboard', sellerDashboardRoutes);
app.use('/api/seller/workforce', sellerWorkforceRoutes);
app.use('/api/internal', sellerInternalRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
