import mongoose from 'mongoose';
import { databaseConfig } from './database.config.js';
import { env } from './env.js';

let cachedPromise = null;

export const connectMongo = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!databaseConfig.mongo.url) {
    console.warn('[MongoDB] Warning: SELLER_MONGO_DATABASE_URL is not configured.');
    return null;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  try {
    cachedPromise = mongoose.connect(databaseConfig.mongo.url, {
      dbName: databaseConfig.mongo.databaseName,
      maxPoolSize: process.env.VERCEL ? 5 : 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 20000,
      autoIndex: env.nodeEnv !== 'production',
    });

    const conn = await cachedPromise;
    return conn;
  } catch (error) {
    cachedPromise = null;
    throw new Error(`MongoDB connection failed: ${error.message}`);
  }
};

export default connectMongo;
