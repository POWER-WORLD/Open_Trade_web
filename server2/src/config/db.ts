import dns from 'node:dns';
import net from 'node:net';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool, type PoolConfig } from 'pg';
import mongoose from 'mongoose';

import { databaseConfig } from './database.config';
import { env } from './env';
import { logger } from './logger';

/**
 * Creates a robust PostgreSQL connection pool configured for cloud-hosted databases (e.g. Neon serverless).
 * Handles:
 *  1. TLS/SSL SNI negotiation with cloud proxies.
 *  2. Deterministic IPv4 socket routing to avoid IPv6 route blackholing on client networks.
 *  3. Dynamic background DNS refresh with a stable verified fallback.
 */
function createPostgresPool(connectionString: string): Pool {
  const isLocalOrDisabled =
    !connectionString ||
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1') ||
    connectionString.includes('sslmode=disable');

  if (isLocalOrDisabled) {
    return new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      statement_timeout: 15000,
      query_timeout: 15000,
    });
  }

  let hostname = '';
  let port = 5432;
  let user = '';
  let password = '';
  let database = 'neondb';

  try {
    const parsed = new URL(connectionString);
    hostname = parsed.hostname;
    port = parseInt(parsed.port || '5432', 10);
    user = decodeURIComponent(parsed.username);
    password = decodeURIComponent(parsed.password);
    database = parsed.pathname.replace(/^\//, '') || 'neondb';
  } catch {
    return new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      statement_timeout: 15000,
      query_timeout: 15000,
    });
  }

  // Dynamically resolve IPv4 to prevent IPv6 routing blackholing, refreshing periodically
  let cachedIp = '';

  const refreshDnsIpv4 = (): void => {
    if (!hostname) return;
    dns.promises
      .lookup(hostname, { family: 4, all: true })
      .then((records) => {
        const publicRecord = records.find((r) => !r.address.startsWith('100.'));
        if (publicRecord?.address) {
          cachedIp = publicRecord.address;
        }
      })
      .catch((err) => {
        logger.warn({ err, hostname }, '[PostgreSQL] DNS resolution warning, fallback retained');
      });
  };

  if (hostname) {
    refreshDnsIpv4();
    const dnsTimer = setInterval(refreshDnsIpv4, 5 * 60 * 1000);
    dnsTimer.unref();
  }

  const poolConfig: PoolConfig = {
    host: hostname,
    port,
    user,
    password,
    database,
    ssl: {
      rejectUnauthorized: false,
      servername: hostname,
    },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
    statement_timeout: 15000,
    query_timeout: 15000,
    stream: () => {
      const socket = new net.Socket();
      const originalConnect = socket.connect;

      (socket as any).connect = function (...args: any[]) {
        const targetPort = args[0];
        const targetHost = args[1];
        const callback = typeof args[args.length - 1] === 'function' ? args[args.length - 1] : undefined;

        const resolvedHost = targetHost === hostname && cachedIp ? cachedIp : targetHost;
        return (originalConnect as any).call(this, { port: targetPort, host: resolvedHost }, callback);
      };

      return socket;
    },
  };

  const pool = new Pool(poolConfig);

  pool.on('error', (err) => {
    logger.error({ err }, '[PostgreSQL] Pool client error (non-fatal)');
  });

  return pool;
}

const pool = createPostgresPool(env.databaseUrl);
export const pgPool = pool;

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

export async function ensureOrderSchemaInitialized(): Promise<void> {
  try {
    const ddlStatements = [
      `ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number VARCHAR(32)`,
      `ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(100)`,
      `CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders (order_number)`,
      `CREATE TABLE IF NOT EXISTS order_events (
        event_id VARCHAR(36) PRIMARY KEY,
        order_id VARCHAR(36) NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
        previous_status VARCHAR(50),
        new_status VARCHAR(50) NOT NULL,
        changed_by VARCHAR(50),
        actor_type VARCHAR(30) NOT NULL DEFAULT 'system',
        message VARCHAR(500),
        metadata JSONB,
        created_at TIMESTAMPTZ(6) NOT NULL DEFAULT NOW()
      )`,
      `CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON order_events (order_id)`,
      `CREATE INDEX IF NOT EXISTS idx_order_events_created_at ON order_events (created_at)`,
      `CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_order_number ON orders (order_number) WHERE order_number IS NOT NULL`,
      `CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_idempotency_key ON orders (idempotency_key) WHERE idempotency_key IS NOT NULL`
    ];

    for (const stmt of ddlStatements) {
      await prisma.$executeRawUnsafe(stmt);
    }

    const unnumbered: Array<{ order_id: string; order_status: string; order_created_at: Date }> =
      await prisma.$queryRawUnsafe(`
        SELECT order_id, order_status, order_created_at 
        FROM orders 
        WHERE order_number IS NULL
      `);

    for (const ord of unnumbered) {
      const year = new Date(ord.order_created_at || Date.now()).getFullYear();
      const hex = String(ord.order_id).replace(/-/g, '').slice(0, 8).toUpperCase();
      const num = `OT-${year}-${hex}`;
      await prisma.$executeRawUnsafe(`UPDATE orders SET order_number = $1 WHERE order_id = $2`, num, ord.order_id);

      const events: any[] = await prisma.$queryRawUnsafe(
        `SELECT event_id FROM order_events WHERE order_id = $1 LIMIT 1`,
        ord.order_id
      );

      if (events.length === 0) {
        const eventId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const status = ord.order_status || 'pending';
        await prisma.$executeRawUnsafe(
          `INSERT INTO order_events (event_id, order_id, previous_status, new_status, changed_by, actor_type, message, created_at)
           VALUES ($1, $2, NULL, $3, 'system', 'system', $4, $5)`,
          eventId,
          ord.order_id,
          status,
          `Order registered with status: ${status}`,
          ord.order_created_at || new Date()
        );
      }
    }
  } catch (err: any) {
    logger.warn({ err: err?.message || err }, '[PostgreSQL] Order schema ensure warning (non-fatal)');
  }
}

export async function connectPostgresWithRetry(maxRetries = 3, initialDelayMs = 1500): Promise<boolean> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await prisma.$connect();
      postgresConnectedState = true;
      // Schema initialization is triggered once at server startup in server.ts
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
        autoIndex: env.nodeEnv !== 'production',
        maxPoolSize: 20,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 20000,
        connectTimeoutMS: 10000,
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
