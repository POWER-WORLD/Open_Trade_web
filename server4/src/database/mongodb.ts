import mongoose from 'mongoose';

// Primary connection: Admin cluster (opentrade_admin_db)
export const connectMongoDB = async () => {
  try {
    const uri = process.env.ADMIN_MONGO_DATABASE_URL || process.env.MONGODB_URI;
    if (!uri) {
      throw new Error('ADMIN_MONGO_DATABASE_URL or MONGODB_URI environment variable is not set');
    }

    const dbName = process.env.ADMIN_MONGO_DATABASE_NAME || 'opentrade_admin_db';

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
    const uri = process.env.WORKFORCE_MONGO_DATABASE_URL || process.env.DELIVERY_MONGO_DATABASE_URL;
    if (!uri) {
      console.warn('⚠️  WORKFORCE_MONGO_DATABASE_URL is not configured. Workforce management features will be unavailable.');
      return;
    }

    const dbName = process.env.WORKFORCE_MONGO_DATABASE_NAME || 'opentrade_workforce_db';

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
    const uri = process.env.SELLER_MONGO_DATABASE_URL;
    if (!uri) {
      console.warn('⚠️  SELLER_MONGO_DATABASE_URL is not configured. Seller data features will be unavailable.');
      return;
    }

    const dbName = process.env.SELLER_MONGO_DATABASE_NAME || 'opentrade_seller_db';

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
