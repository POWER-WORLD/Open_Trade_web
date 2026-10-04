import dns from 'node:dns';
import { Pool } from 'pg';
import { databaseConfig } from '../config/database.config';

try {
  dns.setDefaultResultOrder('ipv4first');
} catch {}

const connStr = databaseConfig.postgres.url || '';

export const pool = new Pool({
  connectionString: connStr,
  connectionTimeoutMillis: 15000,
  idleTimeoutMillis: 30000,
  max: 10,
  ssl: connStr.includes('neon.tech') ? { rejectUnauthorized: false } : undefined,
});

pool.on('error', (err) => {
  console.error('[Delivery Pool] Idle client pool error (non-fatal):', err.message);
});

export async function query<T>(text: string, params?: unknown[], retries = 1, delayMs = 500): Promise<T[]> {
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
