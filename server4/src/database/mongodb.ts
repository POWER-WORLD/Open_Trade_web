import mongoose from 'mongoose';
import { databaseConfig } from '../config/database.config';

// Primary connection: Admin cluster (opentrade_admin_db)
export const connectMongoDB = async () => {
  try {
    const uri = databaseConfig.mongo.primary.url;
    if (!uri) {
      throw new Error('ADMIN_MONGO_DATABASE_URL is not configured in databaseConfig');
    }

    const dbName = databaseConfig.mongo.primary.databaseName;

    await mongoose.connect(uri, {
      dbName,
    });

    console.log(`✅ Connected to Admin MongoDB (${dbName})`);
  } catch (error) {
    console.error('❌ Admin MongoDB Connection Error:', error);
    process.exit(1);
  }
};

// Secondary connection: Workforce cluster (opentrade_workforce_db)
let workforceConnection: mongoose.Connection | null = null;

export const connectWorkforceMongoDB = async () => {
  console.info('ℹ️  server4 is configured with database-per-service isolation. Workforce data accessed via workforceApiClient.');
};

export const getWorkforceDb = (): any => {
  return (mongoose.connection as any).db;
};

// Seller cluster secondary connection
export const connectSellerMongoDB = async () => {
  console.info('ℹ️  server4 is configured with database-per-service isolation. Seller data accessed via sellerApiClient.');
};

export const getSellerDb = (): any => {
  return (mongoose.connection as any).db;
};

