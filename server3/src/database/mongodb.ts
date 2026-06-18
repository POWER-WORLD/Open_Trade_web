import mongoose from 'mongoose';
import { databaseConfig } from '../config/database.config';

let isConnected = false;

export async function connectMongoDB() {
  if (isConnected) {
    console.log('✓ MongoDB already connected');
    return mongoose.connection;
  }

  try {
    if (!databaseConfig.mongo.url) {
      throw new Error('MONGODB_URI is required but not set');
    }

    await mongoose.connect(databaseConfig.mongo.url, {
      dbName: databaseConfig.mongo.databaseName,
      maxPoolSize: 10,
      minPoolSize: 2,
    });

    isConnected = true;
    console.log('✓ MongoDB connected successfully');
    return mongoose.connection;
  } catch (error) {
    console.error('✗ MongoDB connection failed:', error);
    throw error;
  }
}

export function getMongoDb() {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('MongoDB connection is not initialized');
  }
  return db;
}

export { mongoose };
