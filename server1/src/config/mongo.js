import mongoose from 'mongoose';
import { databaseConfig } from './database.config.js';

export const connectMongo = async () => {
  try {
    await mongoose.connect(databaseConfig.mongo.url, {
      dbName: databaseConfig.mongo.databaseName
    });
  } catch (error) {
    throw new Error(`MongoDB connection failed: ${error.message}`);
  }
};
