import { PrismaClient } from '@prisma/client';
import mongoose from 'mongoose';

import { databaseConfig } from './database.config';
import { env } from './env';
import { logger } from './logger';

export const prisma = new PrismaClient({
  log: env.nodeEnv === 'production' ? ['error'] : ['warn', 'error'],
});

export type DatabaseConnectionStatus = {
  mongoConnected: boolean;
  postgresConnected: boolean;
};

export async function connectDatabase(): Promise<DatabaseConnectionStatus> {
  let postgresConnected = false;
  let mongoConnected = false;

  try {
    await prisma.$connect();
    postgresConnected = true;
  } catch (error) {
    logger.error(error, 'Prisma connection failed');
    throw error;
  }

  if (!databaseConfig.mongo.url) {
    logger.warn('MONGO_DATABASE_URL is not configured. Messaging APIs will be unavailable.');
    return {
      mongoConnected,
      postgresConnected,
    };
  }

  if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
    mongoConnected = true;
  } else {
    try {
      await mongoose.connect(databaseConfig.mongo.url, {
        dbName: databaseConfig.mongo.databaseName,
        autoIndex: true,
      });
      mongoConnected = (mongoose.connection.readyState as any) === mongoose.ConnectionStates.connected;
    } catch (error) {
      logger.error(error, 'Mongoose connection failed');
      throw error;
    }
  }

  return {
    mongoConnected,
    postgresConnected,
  };
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.disconnected) {
    await mongoose.disconnect();
  }

  await prisma.$disconnect();
}
