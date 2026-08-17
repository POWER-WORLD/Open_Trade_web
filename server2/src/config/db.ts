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

let dbConnectedState = false;

export function isDatabaseConnected(): boolean {
  return dbConnectedState;
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectPostgresWithRetry(maxRetries = 3, initialDelayMs = 1500): Promise<boolean> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await prisma.$connect();
      return true;
    } catch (error) {
      if (attempt < maxRetries) {
        logger.warn(
          `Prisma Postgres connection attempt ${attempt}/${maxRetries} failed (Neon serverless DB may be waking up). Retrying in ${initialDelayMs}ms...`
        );
        await delay(initialDelayMs * attempt);
      } else {
        logger.error(error, `Prisma connection failed after ${maxRetries} attempts`);
      }
    }
  }
  return false;
}

async function connectMongo(): Promise<boolean> {
  if (!databaseConfig.mongo.url) {
    logger.warn('MONGO_DATABASE_URL is not configured. Messaging APIs will be unavailable.');
    return false;
  }

  if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
    return true;
  }

  try {
    await mongoose.connect(databaseConfig.mongo.url, {
      dbName: databaseConfig.mongo.databaseName,
      autoIndex: true,
    });
    return (mongoose.connection.readyState as any) === mongoose.ConnectionStates.connected;
  } catch (error) {
    logger.error(error, 'Mongoose connection failed');
    return false;
  }
}

export async function connectDatabase(): Promise<DatabaseConnectionStatus> {
  const [postgresConnected, mongoConnected] = await Promise.all([
    connectPostgresWithRetry(),
    connectMongo(),
  ]);

  dbConnectedState = postgresConnected || mongoConnected;

  return {
    mongoConnected,
    postgresConnected,
  };
}

export async function disconnectDatabase(): Promise<void> {
  dbConnectedState = false;
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.disconnected) {
    await mongoose.disconnect();
  }

  await prisma.$disconnect();
}

