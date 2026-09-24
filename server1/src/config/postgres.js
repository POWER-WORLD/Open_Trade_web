import dns from 'node:dns';
import pg from 'pg';
import { databaseConfig } from './database.config.js';

try {
  dns.setDefaultResultOrder('verbatim');
} catch { }

const { Pool } = pg;

const connectionString = databaseConfig.postgres.url || '';

const isLocalOrDisabled =
  !connectionString ||
  connectionString.includes('localhost') ||
  connectionString.includes('127.0.0.1') ||
  connectionString.includes('sslmode=disable');

const sslConfig = isLocalOrDisabled ? false : { rejectUnauthorized: false };

export const pgPool = new Pool({
  connectionString: connectionString || undefined,
  ssl: sslConfig,
  connectionTimeoutMillis: 15000,
  idleTimeoutMillis: 30000,
  max: 10,
});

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
