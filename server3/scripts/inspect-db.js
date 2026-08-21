const dotenv = require('dotenv');
const { Pool } = require('pg');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PG_URL = process.env.DELIVERY_NEON_DATABASE_URL || process.env.DATABASE_URL;

async function inspect() {
  const pool = new Pool({ connectionString: PG_URL });
  const client = await pool.connect();

  const tables = ['delivery_agents', 'service_operators'];
  for (const table of tables) {
    console.log(`\nColumns for table [${table}]:`);
    const res = await client.query(
      `SELECT column_name, data_type 
       FROM information_schema.columns 
       WHERE table_name = $1`,
      [table]
    );
    console.log(res.rows);
  }

  client.release();
  await pool.end();
}

inspect().catch(console.error);
