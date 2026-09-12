import dns from 'node:dns';
import pg from 'pg';
import { databaseConfig } from './database.config.js';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

const { Pool } = pg;

const connectionString = databaseConfig.postgres.url || '';

export const pgPool = new Pool({
  connectionString,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  max: 10,
});

export const testPostgresConnection = async (retries = 3, delayMs = 1500) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const client = await pgPool.connect();
      try {
        await client.query('SELECT 1');
        return true;
      } finally {
        client.release();
      }
    } catch (error) {
      if (attempt < retries) {
        console.warn(`[PostgreSQL] Connection attempt ${attempt}/${retries} failed (${error.name}: ${error.message || error.code || error}). Retrying in ${delayMs}ms...`);
        await new Promise((r) => setTimeout(r, delayMs * attempt));
      } else {
        throw error;
      }
    }
  }
};
