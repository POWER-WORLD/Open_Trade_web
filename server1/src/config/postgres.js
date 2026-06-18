import { Pool } from 'pg';
import { databaseConfig } from './database.config.js';

export const pgPool = new Pool({
  connectionString: databaseConfig.postgres.url,
  ssl: {
    rejectUnauthorized: false
  }
});

export const testPostgresConnection = async () => {
  const client = await pgPool.connect();
  try {
    await client.query('SELECT 1');
  } finally {
    client.release();
  }
};
