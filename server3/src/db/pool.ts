import dns from 'node:dns';
import net from 'node:net';
import { Pool, type PoolClient, type PoolConfig } from 'pg';
import { databaseConfig } from '../config/database.config';
import { rawEnv } from '../config/env';
import { logger } from '../config/logger';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

const connStr = databaseConfig.postgres.url || '';

const TRANSIENT_PG_CODES = new Set(['ETIMEDOUT', 'ECONNRESET', 'EPIPE', 'ECONNREFUSED', '57P01', '57P02', '57P03']);
const SCHEMA_DRIFT_PG_CODES = new Set(['42P01', '42703', '42883']);

function createDeliveryPool(connectionString: string): Pool {
  const poolBounds = {
    max: rawEnv.PG_POOL_MAX,
    idleTimeoutMillis: rawEnv.PG_IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: rawEnv.PG_CONNECTION_TIMEOUT_MS,
    statement_timeout: rawEnv.PG_STATEMENT_TIMEOUT_MS,
    query_timeout: rawEnv.PG_QUERY_TIMEOUT_MS,
    idle_in_transaction_session_timeout: rawEnv.PG_IDLE_IN_TX_TIMEOUT_MS,
  };

  if (!connectionString) {
    return new Pool(poolBounds);
  }

  const isLocalOrDisabled =
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1') ||
    connectionString.includes('sslmode=disable');

  if (isLocalOrDisabled) {
    return new Pool({
      connectionString,
      ...poolBounds,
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
      ...poolBounds,
      ssl: { rejectUnauthorized: false },
    });
  }

  let cachedIp: string | null = null;
  let cachedAt = 0;
  let inflightDns: Promise<void> | null = null;

  const refreshDnsCache = (): void => {
    if (!hostname || inflightDns) return;
    if (cachedIp && Date.now() - cachedAt < rawEnv.PG_DNS_CACHE_TTL_MS) return;

    inflightDns = dns.promises
      .lookup(hostname, { family: 4, all: true })
      .then((records) => {
        const pub = records.find((r) => !r.address.startsWith('100.'));
        if (pub?.address) {
          cachedIp = pub.address;
          cachedAt = Date.now();
        }
      })
      .catch((err) => {
        logger.warn({ err: err?.message }, '[Delivery Pool] DNS resolution warning');
      })
      .finally(() => {
        inflightDns = null;
      });
  };

  refreshDnsCache();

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
    ...poolBounds,
    stream: () => {
      refreshDnsCache();
      const socket = new net.Socket();
      const originalConnect = socket.connect;

      (socket as any).connect = function (...args: any[]) {
        const targetPort = args[0];
        const targetHost = args[1];
        const callback = typeof args[args.length - 1] === 'function' ? args[args.length - 1] : undefined;

        const isFresh = cachedIp && Date.now() - cachedAt < rawEnv.PG_DNS_CACHE_TTL_MS * 2;
        const resolvedHost = targetHost === hostname && isFresh ? cachedIp : targetHost;
        return (originalConnect as any).call(this, { port: targetPort, host: resolvedHost }, callback);
      };

      return socket;
    },
  };

  return new Pool(poolConfig);
}

export const pool = createDeliveryPool(connStr);

pool.on('error', (err) => {
  logger.error({ err: err.message, code: (err as any).code }, '[Delivery Pool] Idle client pool error');
});

function isTransientPgError(error: any): boolean {
  const code = String(error?.code || '');
  const message = String(error?.message || '').toLowerCase();
  return TRANSIENT_PG_CODES.has(code) || message.includes('timeout') || message.includes('connection terminated');
}

export async function query<T>(text: string, params?: unknown[], retries = 2, delayMs = 300): Promise<T[]> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await pool.query(text, params);
      return result.rows as T[];
    } catch (error: any) {
      lastError = error;
      if (attempt < retries && isTransientPgError(error)) {
        await new Promise((r) => setTimeout(r, delayMs * attempt));
        continue;
      }
      logger.error(
        { code: error?.code, message: error?.message, detail: error?.detail },
        '[Delivery Pool] PostgreSQL query error',
      );
      throw error;
    }
  }
  throw lastError;
}

export async function queryOne<T>(text: string, params?: unknown[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/**
 * Executes read-only queries against tables that may experience schema drift or absence
 * in legacy deployments, logging the exact PostgreSQL error before returning a safe fallback.
 */
export async function safeReadQuery<T>(text: string, params?: unknown[], fallback: T[] = []): Promise<T[]> {
  try {
    return await query<T>(text, params);
  } catch (error: any) {
    logger.warn(
      { code: error?.code, message: error?.message, schemaDrift: SCHEMA_DRIFT_PG_CODES.has(String(error?.code || '')) },
      '[Delivery Pool] Read query failed; returning safe fallback',
    );
    return fallback;
  }
}

export async function safeReadOne<T>(text: string, params?: unknown[]): Promise<T | null> {
  const rows = await safeReadQuery<T>(text, params, []);
  return rows[0] ?? null;
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error: any) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackErr: any) {
      logger.error({ err: rollbackErr?.message }, '[Delivery Pool] Transaction rollback failed');
    }
    logger.error({ code: error?.code, message: error?.message }, '[Delivery Pool] Transaction aborted');
    throw error;
  } finally {
    client.release();
  }
}
