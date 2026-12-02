import mongoose from 'mongoose';
import { databaseConfig } from '../config/database.config';

const MONGO_POOL_OPTIONS: mongoose.ConnectOptions = {
  maxPoolSize: 20,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 20000,
};

// Primary connection: Admin cluster (opentrade_admin_db)
export const connectMongoDB = async (): Promise<void> => {
  const uri = databaseConfig.mongo.primary.url;
  if (!uri) {
    throw new Error('ADMIN_MONGO_DATABASE_URL is not configured in databaseConfig');
  }

  const dbName = databaseConfig.mongo.primary.databaseName;

  await mongoose.connect(uri, {
    ...MONGO_POOL_OPTIONS,
    dbName,
  });
};

// Secondary connection: Workforce cluster (opentrade_workforce_db)
let workforceConnection: mongoose.Connection | null = null;

export const connectWorkforceMongoDB = async (): Promise<void> => {
  const uri = databaseConfig.mongo.workforce.url;
  if (!uri) return;
  const dbName = databaseConfig.mongo.workforce.databaseName || 'opentrade_workforce_db';
  try {
    workforceConnection = await mongoose.createConnection(uri, {
      ...MONGO_POOL_OPTIONS,
      dbName,
    }).asPromise();
  } catch (err: any) {
    workforceConnection = null;
    console.warn('[MongoDB] Workforce secondary connection warning:', err.message);
  }
};

export const getWorkforceDb = (): any => {
  if (!workforceConnection || workforceConnection.readyState !== 1) {
    return null;
  }
  return workforceConnection.db ?? null;
};

export const getWorkforceConnectionState = (): number => {
  return workforceConnection?.readyState ?? 0;
};

// Seller cluster secondary connection (opentrade_seller_db - Single Source of Truth)
let sellerConnection: mongoose.Connection | null = null;

export const connectSellerMongoDB = async (): Promise<void> => {
  const uri = databaseConfig.mongo.seller.url;
  if (!uri) return;
  const dbName = databaseConfig.mongo.seller.databaseName || 'opentrade_seller_db';
  try {
    sellerConnection = await mongoose.createConnection(uri, {
      ...MONGO_POOL_OPTIONS,
      dbName,
    }).asPromise();
  } catch (err: any) {
    sellerConnection = null;
    console.warn('[MongoDB] Seller secondary connection warning:', err.message);
  }
};

export const getSellerDb = (): any => {
  if (!sellerConnection || sellerConnection.readyState !== 1) {
    return null;
  }
  return sellerConnection.db ?? null;
};

export const getSellerConnectionState = (): number => {
  return sellerConnection?.readyState ?? 0;
};

export const closeMongoConnections = async (): Promise<void> => {
  await Promise.allSettled([
    workforceConnection ? workforceConnection.close() : Promise.resolve(),
    sellerConnection ? sellerConnection.close() : Promise.resolve(),
    mongoose.disconnect(),
  ]);
  workforceConnection = null;
  sellerConnection = null;
};
