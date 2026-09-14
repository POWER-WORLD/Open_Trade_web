import mongoose from 'mongoose';
import { databaseConfig } from '../config/database.config';

// Primary connection: Admin cluster (opentrade_admin_db)
export const connectMongoDB = async () => {
  const uri = databaseConfig.mongo.primary.url;
  if (!uri) {
    throw new Error('ADMIN_MONGO_DATABASE_URL is not configured in databaseConfig');
  }

  const dbName = databaseConfig.mongo.primary.databaseName;

  await mongoose.connect(uri, {
    dbName,
  });
};

// Secondary connection: Workforce cluster (opentrade_workforce_db)
let workforceConnection: mongoose.Connection | null = null;

export const connectWorkforceMongoDB = async () => {
  const uri = databaseConfig.mongo.workforce.url;
  if (!uri) return;
  const dbName = databaseConfig.mongo.workforce.databaseName || 'opentrade_workforce_db';
  try {
    workforceConnection = await mongoose.createConnection(uri, { dbName }).asPromise();
    console.log('[MongoDB] Connected to shared Workforce DB (opentrade_workforce_db)');
  } catch (err: any) {
    console.warn('[MongoDB] Workforce secondary connection warning:', err.message);
  }
};

export const getWorkforceDb = (): any => {
  return workforceConnection?.db || (mongoose.connection as any).db;
};

// Seller cluster secondary connection (opentrade_seller_db - Option A Single Source of Truth)
let sellerConnection: mongoose.Connection | null = null;

export const connectSellerMongoDB = async () => {
  const uri = databaseConfig.mongo.seller.url;
  if (!uri) return;
  const dbName = databaseConfig.mongo.seller.databaseName || 'opentrade_seller_db';
  try {
    sellerConnection = await mongoose.createConnection(uri, { dbName }).asPromise();
    console.log('[MongoDB] Connected to shared Seller DB (opentrade_seller_db)');
  } catch (err: any) {
    console.warn('[MongoDB] Seller secondary connection warning:', err.message);
  }
};

export const getSellerDb = (): any => {
  return sellerConnection?.db || (mongoose.connection as any).db;
};

