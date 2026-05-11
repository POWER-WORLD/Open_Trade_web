import mongoose from 'mongoose';
import { env } from './env.js';

export const connectMongo = async () => {
  try {
    await mongoose.connect(env.mongodbUrl, {
      dbName: env.mongodbDbName
    });
  } catch (error) {
    throw new Error(`MongoDB connection failed: ${error.message}`);
  }
};
