const dotenv = require('dotenv');
const { Pool } = require('pg');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PG_URL = process.env.DELIVERY_NEON_DATABASE_URL || process.env.DATABASE_URL;

async function run() {
  const pool = new Pool({ connectionString: PG_URL });
  const client = await pool.connect();

  console.log('Adding password_hash column to PostgreSQL tables if missing...');
  await client.query(`
    ALTER TABLE delivery_agents ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
    ALTER TABLE service_operators ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
  `);

  console.log('Successfully updated PostgreSQL table schemas.');
  client.release();
  await pool.end();
}

run().catch(console.error);
