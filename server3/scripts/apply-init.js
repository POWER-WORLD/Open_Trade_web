const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { Pool } = require('pg');

dotenv.config();

const DATABASE_URL = process.env.DELIVERY_NEON_DATABASE_URL || process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DELIVERY_NEON_DATABASE_URL or DATABASE_URL is required in server3/.env');
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL });

async function applyInit() {
  const filePath = path.join(__dirname, 'init.sql');
  const sql = fs.readFileSync(filePath, 'utf8');

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query(sql);

    await client.query('COMMIT');
    console.log('Init SQL applied successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Failed to apply init SQL:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

applyInit().catch(() => process.exit(1));
