import { Pool } from 'pg';
import { env } from './env.js';

export const pgPool = new Pool({
  connectionString: env.postgresUrl,
  ssl: {
    rejectUnauthorized: false
  }
});

export const buyerPgPool = new Pool({
  connectionString: env.buyerPostgresUrl,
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

  const buyerClient = await buyerPgPool.connect();
  try {
    await buyerClient.query('SELECT 1');
  } finally {
    buyerClient.release();
  }
};
