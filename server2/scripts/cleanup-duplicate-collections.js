const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const mongoUri = process.env.BUYER_MONGO_DATABASE_URL;
const dbName = process.env.BUYER_MONGO_DATABASE_NAME || 'opentrade_buyer_db';

if (!mongoUri) {
  console.error('[Cleanup] Error: BUYER_MONGO_DATABASE_URL not found in .env');
  process.exit(1);
}

const REDUNDANT_COLLECTIONS = [
  'marketplace_products',
  'marketplace_services',
  'marketplace_shops',
  'marketplace_providers',
  'marketplace_sync_logs'
];

async function run() {
  console.log(`[Cleanup] Connecting to ${dbName}...`);
  await mongoose.connect(mongoUri, { dbName });
  const db = mongoose.connection.db;

  const existingCollections = (await db.listCollections().toArray()).map((c) => c.name);
  console.log('[Cleanup] Existing collections in DB:', existingCollections);

  for (const colName of REDUNDANT_COLLECTIONS) {
    if (existingCollections.includes(colName)) {
      console.log(`[Cleanup] Dropping redundant collection: ${colName}...`);
      await db.collection(colName).drop();
      console.log(`[Cleanup] Successfully dropped: ${colName}`);
    } else {
      console.log(`[Cleanup] Collection ${colName} does not exist (already clean).`);
    }
  }

  const remaining = (await db.listCollections().toArray()).map((c) => c.name);
  console.log('\n[Cleanup] Remaining collections in Buyer MongoDB:', remaining);

  await mongoose.disconnect();
  console.log('[Cleanup] Done.');
}

run().catch((err) => {
  console.error('[Cleanup] Failed:', err);
  process.exit(1);
});
