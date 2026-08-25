import dns from 'node:dns';
import pg from 'pg';
import { databaseConfig } from './database.config.js';

dns.setDefaultResultOrder('ipv4first');

const { Pool } = pg;

const rawUrl = databaseConfig.postgres.url || '';
// Strip -pooler from hostname for standard pg Pool, and clean sslmode query params
const connectionString = rawUrl
  .replace(/-pooler\./g, '.')
  .replace(/([?&])sslmode=[^&]*&?/g, '$1')
  .replace(/\?$/, '');

export const pgPool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false
  },
  connectionTimeoutMillis: 30000,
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
        console.warn(`[PostgreSQL] Connection attempt ${attempt}/${retries} failed (${error.message}). Retrying in ${delayMs}ms...`);
        await new Promise((r) => setTimeout(r, delayMs * attempt));
      } else {
        throw error;
      }
    }
  }
};
