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
// Used by admin routes that manage delivery/service workers
let workforceConnection: mongoose.Connection | null = null;

export const connectWorkforceMongoDB = async () => {
  try {
    const uri = databaseConfig.mongo.workforce.url;
    if (!uri) {
      console.warn('⚠️  WORKFORCE_MONGO_DATABASE_URL is not configured. Workforce management features will be unavailable.');
      return;
    }

    const dbName = databaseConfig.mongo.workforce.databaseName;

    workforceConnection = mongoose.createConnection(uri, {
      dbName,
    });

    workforceConnection.on('connected', () => {
      console.log(`✅ Connected to Workforce MongoDB (${dbName})`);
    });

    workforceConnection.on('error', (err) => {
      console.error('❌ Workforce MongoDB Connection Error:', err);
    });
  } catch (error) {
    console.error('❌ Workforce MongoDB Connection Error:', error);
  }
};

export const getWorkforceDb = () => {
  if (!workforceConnection || workforceConnection.readyState !== mongoose.ConnectionStates.connected) {
    throw new Error('Workforce MongoDB connection is not available.');
  }
  return workforceConnection.db!;
};

// Seller cluster secondary connection (read-only for admin dashboard)
let sellerConnection: mongoose.Connection | null = null;

export const connectSellerMongoDB = async () => {
  try {
    const uri = databaseConfig.mongo.seller.url;
    if (!uri) {
      console.warn('⚠️  SELLER_MONGO_DATABASE_URL is not configured. Seller data features will be unavailable.');
      return;
    }

    const dbName = databaseConfig.mongo.seller.databaseName;

    sellerConnection = mongoose.createConnection(uri, {
      dbName,
    });

    sellerConnection.on('connected', () => {
      console.log(`✅ Connected to Seller MongoDB (${dbName}) [read-only]`);
    });

    sellerConnection.on('error', (err) => {
      console.error('❌ Seller MongoDB Connection Error:', err);
    });
  } catch (error) {
    console.error('❌ Seller MongoDB Connection Error:', error);
  }
};

export const getSellerDb = () => {
  if (!sellerConnection || sellerConnection.readyState !== mongoose.ConnectionStates.connected) {
    throw new Error('Seller MongoDB connection is not available.');
  }
  return sellerConnection.db!;
};
