import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import mongoose from 'mongoose';

import { databaseConfig } from './database.config';
import { env } from './env';
import { logger } from './logger';

const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

const adapter = new PrismaPg(pool);

export const prisma = new PrismaClient({
  adapter,
  log: env.nodeEnv === 'production' ? ['error'] : ['warn', 'error'],
});

export type DatabaseConnectionStatus = {
  mongoConnected: boolean;
  postgresConnected: boolean;
};

let postgresConnectedState = false;
let mongoConnectedState = false;

export function isDatabaseConnected(): boolean {
  return postgresConnectedState && mongoConnectedState;
}

export function isPostgresConnected(): boolean {
  return postgresConnectedState;
}

export function isMongoConnected(): boolean {
  return mongoConnectedState;
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function connectPostgresWithRetry(maxRetries = 3, initialDelayMs = 1500): Promise<boolean> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await prisma.$connect();
      postgresConnectedState = true;
      return true;
    } catch (error) {
      postgresConnectedState = false;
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

export async function connectMongoWithRetry(maxRetries = 3, initialDelayMs = 1500): Promise<boolean> {
  if (!databaseConfig.mongo.url) {
    logger.warn('MONGO_DATABASE_URL is not configured. Messaging APIs will be unavailable.');
    mongoConnectedState = false;
    return false;
  }

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
        mongoConnectedState = true;
        return true;
      }

      await mongoose.connect(databaseConfig.mongo.url, {
        dbName: databaseConfig.mongo.databaseName,
        autoIndex: true,
      });
      mongoConnectedState = (mongoose.connection.readyState as any) === mongoose.ConnectionStates.connected;
      if (mongoConnectedState) {
        return true;
      }
    } catch (error) {
      mongoConnectedState = false;
      if (attempt < maxRetries) {
        logger.warn(
          `Mongoose connection attempt ${attempt}/${maxRetries} failed. Retrying in ${initialDelayMs}ms...`
        );
        await delay(initialDelayMs * attempt);
      } else {
        logger.error(error, `Mongoose connection failed after ${maxRetries} attempts`);
      }
    }
  }
  return false;
}

export async function connectDatabase(): Promise<DatabaseConnectionStatus> {
  const [postgresConnected, mongoConnected] = await Promise.all([
    connectPostgresWithRetry(),
    connectMongoWithRetry(),
  ]);

  return {
    mongoConnected,
    postgresConnected,
  };
}

export async function disconnectDatabase(): Promise<void> {
  postgresConnectedState = false;
  mongoConnectedState = false;
  if (mongoose.connection.readyState !== mongoose.ConnectionStates.disconnected) {
    await mongoose.disconnect();
  }

  await prisma.$disconnect();
}

export async function withPrismaRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      const errorMsg = String(error?.message || '');
      const isConnectionError =
        error?.name === 'PrismaClientInitializationError' ||
        error?.name === 'PrismaClientKnownRequestError' ||
        errorMsg.includes('Timed out fetching a new connection') ||
        errorMsg.includes('Can\'t reach database server');

      if (isConnectionError && attempt < retries) {
        logger.warn(`Prisma query connection error on attempt ${attempt}. Retrying connection...`);
        await connectPostgresWithRetry(2, 1000);
        continue;
      }
      throw error;
    }
  }
  throw new Error('Prisma query failed after retries');
}
