const dotenv = require('dotenv');
const { MongoClient } = require('mongodb');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGO_URL = process.env.DELIVERY_MONGO_DATABASE_URL;
const MONGO_DB_NAME = process.env.DELIVERY_MONGO_DATABASE_NAME || 'opentrade_workforce_db';

if (!MONGO_URL) {
  console.error('[Date Migration] Error: DELIVERY_MONGO_DATABASE_URL is missing in server3/.env');
  process.exit(1);
}

async function migrateCollectionDates(db, collectionName) {
  console.log(`\n[Date Migration] Processing collection: ${collectionName}...`);
  const collection = db.collection(collectionName);
  const cursor = collection.find({});
  let migrated = 0;

  while (await cursor.hasNext()) {
    const doc = await cursor.next();
    const updates = {};

    if (typeof doc.createdAt === 'string') {
      const parsed = new Date(doc.createdAt);
      if (!isNaN(parsed.getTime())) {
        updates.createdAt = parsed;
      }
    }

    if (typeof doc.updatedAt === 'string') {
      const parsed = new Date(doc.updatedAt);
      if (!isNaN(parsed.getTime())) {
        updates.updatedAt = parsed;
      }
    }

    if (Object.keys(updates).length > 0) {
      await collection.updateOne({ _id: doc._id }, { $set: updates });
      migrated++;
    }
  }

  console.log(`[Date Migration] Migrated ${migrated} records in ${collectionName} to native BSON Date.`);
}

async function run() {
  const client = new MongoClient(MONGO_URL);
  try {
    await client.connect();
    console.log('[Date Migration] Connected to MongoDB:', MONGO_DB_NAME);
    const db = client.db(MONGO_DB_NAME);

    await migrateCollectionDates(db, 'delivery_agents');
    await migrateCollectionDates(db, 'service_executors');

    console.log('\n[Date Migration] Date standardization completed successfully!');
  } finally {
    await client.close();
  }
}

run().catch((err) => {
  console.error('[Date Migration] Fatal migration error:', err);
  process.exit(1);
});
