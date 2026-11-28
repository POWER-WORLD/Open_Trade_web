import dns from 'node:dns';
import net from 'node:net';
import pg from 'pg';
import { databaseConfig } from './database.config.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch { }

const { Pool } = pg;

const connectionString = databaseConfig.postgres.url || '';

/**
 * Creates an enterprise PostgreSQL connection pool configured for cloud-hosted databases (e.g. Neon serverless).
 * Handles:
 *  1. TLS/SSL SNI negotiation with cloud proxies (servername set to hostname).
 *  2. Deterministic IPv4 socket routing to avoid IPv6 route blackholing on client networks.
 *  3. Dynamic DNS lookup and resilient connection pool handling without hardcoded proxy fallbacks.
 */
function createPostgresPool(rawConnectionString) {
  if (!rawConnectionString) {
    return new Pool();
  }

  const isLocalOrDisabled =
    rawConnectionString.includes('localhost') ||
    rawConnectionString.includes('127.0.0.1') ||
    rawConnectionString.includes('sslmode=disable');

  if (isLocalOrDisabled) {
    return new Pool({
      connectionString: rawConnectionString,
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
    const parsed = new URL(rawConnectionString);
    hostname = parsed.hostname;
    port = parseInt(parsed.port || '5432', 10);
    user = decodeURIComponent(parsed.username);
    password = decodeURIComponent(parsed.password);
    database = parsed.pathname.replace(/^\//, '') || 'neondb';
  } catch {
    return new Pool({
      connectionString: rawConnectionString,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      statement_timeout: 15000,
      query_timeout: 15000,
    });
  }

  // Dynamic DNS resolution cache for resilient IPv4 routing with periodic refresh
  let dynamicResolvedIp = null;

  const refreshDnsIpv4 = () => {
    if (!hostname) return;
    dns.promises
      .lookup(hostname, { family: 4, all: true })
      .then((records) => {
        const ipv4Record = records.find((r) => r.family === 4 && !r.address.startsWith('100.'));
        if (ipv4Record?.address) {
          dynamicResolvedIp = ipv4Record.address;
        }
      })
      .catch((err) => {
        console.warn('[PostgreSQL] Dynamic DNS resolution notice:', err.message);
      });
  };

  if (hostname && process.env.NODE_ENV !== 'test') {
    refreshDnsIpv4();
    const dnsTimer = setInterval(refreshDnsIpv4, 5 * 60 * 1000);
    dnsTimer.unref();
  }

  const poolConfig = {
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

      socket.connect = function (...args) {
        const targetPort = args[0];
        const targetHost = args[1];
        const callback = typeof args[args.length - 1] === 'function' ? args[args.length - 1] : undefined;

        const resolvedHost = targetHost === hostname && dynamicResolvedIp ? dynamicResolvedIp : targetHost;
        return originalConnect.call(this, { port: targetPort, host: resolvedHost, family: 4 }, callback);
      };

      return socket;
    },
  };

  return new Pool(poolConfig);
}

export const pgPool = createPostgresPool(connectionString);

pgPool.on('error', (err) => {
  console.error('[PostgreSQL] Idle client pool error (non-fatal):', err.message);
});

let postgresConnectedState = false;

export function isPostgresConnected() {
  return postgresConnectedState;
}

export const connectPostgresWithRetry = async (maxRetries = 2, initialDelayMs = 1000) => {
  if (!connectionString) {
    console.warn('[PostgreSQL] Warning: SELLER_NEON_DATABASE_URL is not configured.');
    postgresConnectedState = false;
    return false;
  }

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const client = await pgPool.connect();
      try {
        await client.query('SELECT 1');
        postgresConnectedState = true;
        return true;
      } finally {
        client.release();
      }
    } catch (error) {
      postgresConnectedState = false;
      if (attempt < maxRetries) {
        console.warn(
          `[PostgreSQL] Connection attempt ${attempt}/${maxRetries} failed (Neon serverless DB may be waking up). Retrying in ${initialDelayMs * attempt}ms...`
        );
        await new Promise((resolve) => setTimeout(resolve, initialDelayMs * attempt));
      } else {
        console.warn('[PostgreSQL] Connection failed after retries:', error?.message || error);
        throw error;
      }
    }
  }
  return false;
};

export const testPostgresConnection = connectPostgresWithRetry;

export default pgPool;
