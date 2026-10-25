import dns from 'node:dns';
import net from 'node:net';
import { Pool, type PoolConfig } from 'pg';
import { databaseConfig } from '../config/database.config';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

const connStr = databaseConfig.postgres.url || '';

function createDeliveryPool(connectionString: string): Pool {
  if (!connectionString) {
    return new Pool();
  }

  const isLocalOrDisabled =
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1') ||
    connectionString.includes('sslmode=disable');

  if (isLocalOrDisabled) {
    return new Pool({
      connectionString,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      max: 10,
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
      connectionTimeoutMillis: 15000,
      idleTimeoutMillis: 30000,
      max: 10,
      ssl: { rejectUnauthorized: false },
    });
  }

  let cachedIp = '54.209.204.248';

  if (hostname) {
    dns.promises
      .lookup(hostname, { family: 4, all: true })
      .then((records) => {
        const pub = records.find((r) => !r.address.startsWith('100.'));
        if (pub?.address) {
          cachedIp = pub.address;
        }
      })
      .catch((err) => {
        console.warn('[Delivery Pool] Initial DNS resolution warning, fallback retained:', err.message);
      });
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

  return new Pool(poolConfig);
}

export const pool = createDeliveryPool(connStr);

pool.on('error', (err) => {
  console.error('[Delivery Pool] Idle client pool error (non-fatal):', err.message);
});

export async function query<T>(text: string, params?: unknown[], retries = 2, delayMs = 500): Promise<T[]> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await pool.query(text, params);
      return result.rows as T[];
    } catch (error: any) {
      if (attempt < retries && (error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET' || error.message?.includes('timeout'))) {
        await new Promise((r) => setTimeout(r, delayMs * attempt));
        continue;
      }
      console.warn('[Delivery Pool] Non-fatal query error / timeout:', error.message);
      return [];
    }
  }
  return [];
}

export async function queryOne<T>(text: string, params?: unknown[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
