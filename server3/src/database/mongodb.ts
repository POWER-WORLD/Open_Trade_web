import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { databaseConfig } from '../config/database.config';
import { logger } from '../config/logger';

let isConnected = false;
let connectPromise: Promise<mongoose.Connection> | null = null;
let indexPromise: Promise<void> | null = null;
let listenersBound = false;

function bindConnectionListeners(): void {
  if (listenersBound) return;
  listenersBound = true;

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    logger.warn('[MongoDB] Disconnected from opentrade_workforce_db');
  });

  mongoose.connection.on('error', (err) => {
    isConnected = false;
    logger.error({ err: err?.message }, '[MongoDB] Connection error');
  });

  mongoose.connection.on('reconnected', () => {
    isConnected = true;
    logger.info('[MongoDB] Reconnected to opentrade_workforce_db');
  });
}

async function ensureWorkforceIndexes(): Promise<void> {
  if (indexPromise) return indexPromise;
  const db = mongoose.connection.db;
  if (!db) return;

  indexPromise = (async () => {
    const specs: Array<{ collection: string; keys: Record<string, 1 | -1>; options?: { unique?: boolean; sparse?: boolean } }> = [
      // delivery_agents
      { collection: 'delivery_agents', keys: { employeeId: 1 }, options: { sparse: true } },
      { collection: 'delivery_agents', keys: { delivery_id: 1 }, options: { sparse: true } },
      { collection: 'delivery_agents', keys: { agent_id: 1 }, options: { sparse: true } },
      { collection: 'delivery_agents', keys: { agentId: 1 }, options: { sparse: true } },
      { collection: 'delivery_agents', keys: { email: 1 }, options: { sparse: true } },
      { collection: 'delivery_agents', keys: { delivery_email: 1 }, options: { sparse: true } },
      { collection: 'delivery_agents', keys: { status: 1 } },
      // service_executors
      { collection: 'service_executors', keys: { employeeId: 1 }, options: { sparse: true } },
      { collection: 'service_executors', keys: { operatorId: 1 }, options: { sparse: true } },
      { collection: 'service_executors', keys: { provider_id: 1 }, options: { sparse: true } },
      { collection: 'service_executors', keys: { executor_id: 1 }, options: { sparse: true } },
      { collection: 'service_executors', keys: { email: 1 }, options: { sparse: true } },
      { collection: 'service_executors', keys: { provider_email: 1 }, options: { sparse: true } },
      { collection: 'service_executors', keys: { status: 1 } },
      // delivery_agent_applications
      { collection: 'delivery_agent_applications', keys: { applicationId: 1 }, options: { sparse: true } },
      { collection: 'delivery_agent_applications', keys: { email: 1 }, options: { sparse: true } },
      { collection: 'delivery_agent_applications', keys: { phone: 1 }, options: { sparse: true } },
      { collection: 'delivery_agent_applications', keys: { employeeId: 1 }, options: { sparse: true } },
      { collection: 'delivery_agent_applications', keys: { shop_id: 1 }, options: { sparse: true } },
      { collection: 'delivery_agent_applications', keys: { status: 1, submittedAt: -1 } },
      // service_executor_applications
      { collection: 'service_executor_applications', keys: { applicationId: 1 }, options: { sparse: true } },
      { collection: 'service_executor_applications', keys: { email: 1 }, options: { sparse: true } },
      { collection: 'service_executor_applications', keys: { phone: 1 }, options: { sparse: true } },
      { collection: 'service_executor_applications', keys: { employeeId: 1 }, options: { sparse: true } },
      { collection: 'service_executor_applications', keys: { shop_id: 1 }, options: { sparse: true } },
      { collection: 'service_executor_applications', keys: { status: 1, submittedAt: -1 } },
      // delivery_assignments
      { collection: 'delivery_assignments', keys: { delivery_assignment_id: 1 }, options: { sparse: true } },
      { collection: 'delivery_assignments', keys: { delivery_id: 1, delivery_assignment_status: 1 } },
      { collection: 'delivery_assignments', keys: { order_id: 1 } },
      { collection: 'delivery_assignments', keys: { employeeId: 1 }, options: { sparse: true } },
      // service_assignments
      { collection: 'service_assignments', keys: { assignment_id: 1 }, options: { sparse: true } },
      { collection: 'service_assignments', keys: { executor_id: 1, status: 1 } },
      { collection: 'service_assignments', keys: { booking_id: 1 } },
      { collection: 'service_assignments', keys: { employeeId: 1 }, options: { sparse: true } },
      // work_sessions
      { collection: 'work_sessions', keys: { session_id: 1 }, options: { sparse: true } },
      { collection: 'work_sessions', keys: { worker_id: 1, startedAt: -1 } },
      // earnings
      { collection: 'earnings', keys: { earning_id: 1 }, options: { sparse: true } },
      { collection: 'earnings', keys: { worker_id: 1, status: 1, createdAt: -1 } },
      { collection: 'earnings', keys: { delivery_id: 1 }, options: { sparse: true } },
    ];

    const results = await Promise.allSettled(
      specs.map((spec) =>
        db.collection(spec.collection).createIndex(spec.keys, { background: true, ...spec.options }),
      ),
    );

    const rejected = results.filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
    if (rejected.length > 0) {
      logger.warn({ count: rejected.length, firstReason: rejected[0]?.reason?.message }, '[MongoDB] Some indexes could not be created');
    }
  })().catch((err) => {
    indexPromise = null;
    logger.warn({ err: err?.message }, '[MongoDB] Index initialization warning');
  });

  return indexPromise;
}

export async function connectMongoDB() {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectPromise) {
    return connectPromise;
  }

  if (!databaseConfig.mongo.url) {
    throw new Error('MONGODB_URI is required but not set');
  }

  bindConnectionListeners();

  connectPromise = mongoose
    .connect(databaseConfig.mongo.url, {
      dbName: databaseConfig.mongo.databaseName,
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 20000,
      connectTimeoutMS: 10000,
    })
    .then(async () => {
      isConnected = true;
      void ensureWorkforceIndexes();
      return mongoose.connection;
    })
    .catch((err) => {
      isConnected = false;
      throw err;
    })
    .finally(() => {
      connectPromise = null;
    });

  return connectPromise;
}

export function getMongoDb() {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('MongoDB connection is not initialized');
  }
  return db;
}

export async function ensureMongoConnected(_req: Request, _res: Response, next: NextFunction): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    next();
    return;
  }
  try {
    await connectMongoDB();
    next();
  } catch (err) {
    logger.error({ err: (err as Error)?.message }, '[MongoDB] Request-time connection failed');
    next(err);
  }
}

export { mongoose };

