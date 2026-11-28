import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';

import { env } from './config/env.js';
import { databaseConfig } from './config/database.config.js';
import { isOriginAllowed } from './shared/utils/corsHelper.js';
import { testPostgresConnection } from './config/postgres.js';
import { connectMongo } from './config/mongo.js';
import { initializeSchema } from './database/initSchema.js';
import {
  createCompressionMiddleware,
  createRateLimiter,
  noStoreMiddleware
} from './utils/apiHelpers.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import portfolioRoutes from './routes/portfolioRoutes.js';
import shopRoutes from './routes/shopRoutes.js';
import businessDetailsRoutes from './routes/businessDetailsRoutes.js';
import sellerCompatRoutes from './routes/sellerCompatRoutes.js';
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
const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  keyPrefix: 'auth'
});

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
app.use(createCompressionMiddleware({ threshold: 1024 }));
app.use(express.json({ limit: '3mb' }));

// Database connection and schema initialization middleware for Vercel/serverless environments
let dbConnected = false;
let schemaInitialized = false;
let dbConnectPromise = null;

export const setDbConnectedState = (connected, schemaInit) => {
  dbConnected = Boolean(connected);
  schemaInitialized = Boolean(schemaInit);
};

const initializeDatabases = async () => {
  const hasMongoConfig = Boolean(databaseConfig.mongo?.url);
  const hasPgConfig = Boolean(databaseConfig.postgres?.url);

  const [mongoResult, pgResult] = await Promise.allSettled([
    hasMongoConfig ? connectMongo() : Promise.resolve(null),
    hasPgConfig ? testPostgresConnection() : Promise.resolve(false)
  ]);

  let mongoOk = !hasMongoConfig;
  if (mongoResult.status === 'fulfilled') {
    mongoOk = !hasMongoConfig || mongoose.connection.readyState === 1;
  } else {
    console.warn('[MongoDB] Connection warning:', mongoResult.reason?.message || mongoResult.reason);
  }

  let pgOk = !hasPgConfig;
  if (pgResult.status === 'fulfilled') {
    const pgSuccess = Boolean(pgResult.value);
    pgOk = !hasPgConfig || pgSuccess;
    if (pgSuccess && !schemaInitialized) {
      try {
        await initializeSchema();
        schemaInitialized = true;
      } catch (schemaError) {
        pgOk = false;
        console.warn('[PostgreSQL] Schema init warning:', schemaError.message);
      }
    }
  } else {
    console.warn('[PostgreSQL] Optional connection warning:', pgResult.reason?.message || pgResult.reason);
  }

  // Only cache ready state once configured databases connect so failed cold starts can recover
  dbConnected = mongoOk && pgOk;
  if (!dbConnected) {
    dbConnectPromise = null;
  }
};

app.use(async (req, res, next) => {
  if (req.path === '/' || req.path === '/health') {
    return next();
  }

  if (!dbConnected) {
    if (!dbConnectPromise) {
      dbConnectPromise = initializeDatabases().catch((error) => {
        dbConnectPromise = null;
        dbConnected = false;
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
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'openedtrade-seller-backend',
    timestamp: new Date().toISOString()
  });
});

app.use('/api', healthRoutes);
app.use('/api/auth', noStoreMiddleware, authRateLimiter, authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use('/api/shop', shopRoutes);
app.use('/api/business-details', businessDetailsRoutes);
app.use('/api/seller', noStoreMiddleware, sellerCompatRoutes);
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
app.use('/api/financial', noStoreMiddleware, financialRoutes);
app.use('/api/seller/dashboard', sellerDashboardRoutes);
app.use('/api/seller/workforce', sellerWorkforceRoutes);
app.use('/api/internal', noStoreMiddleware, sellerInternalRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
