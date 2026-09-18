import dns from 'node:dns';
import pg from 'pg';
import { databaseConfig } from './database.config.js';

try {
  dns.setDefaultResultOrder('verbatim');
} catch { }

const { Pool } = pg;

const connectionString = databaseConfig.postgres.url || '';

export const pgPool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: true },
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  max: 10,
});

let postgresConnectedState = false;

export function isPostgresConnected() {
  return postgresConnectedState;
}

export const connectPostgresWithRetry = async (maxRetries = 3, initialDelayMs = 1500) => {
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
        console.error('[PostgreSQL] Connection failed after retries:', error?.message || error);
        throw error;
      }
    }
  }
  return false;
};

export const testPostgresConnection = connectPostgresWithRetry;

