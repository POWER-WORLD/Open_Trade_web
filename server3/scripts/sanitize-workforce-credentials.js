const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { MongoClient } = require('mongodb');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGO_URL = process.env.DELIVERY_MONGO_DATABASE_URL;
const MONGO_DB_NAME = process.env.DELIVERY_MONGO_DATABASE_NAME || 'opentrade_workforce_db';

if (!MONGO_URL) {
  console.error('[Sanitize] Error: DELIVERY_MONGO_DATABASE_URL is missing in server3/.env');
  process.exit(1);
}

const isBcryptHash = (str) => {
  return typeof str === 'string' && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(str);
};

async function sanitizeCollection(db, collectionName, idField) {
  console.log(`\n[Sanitize] Processing collection: ${collectionName}...`);
  const collection = db.collection(collectionName);
  const cursor = collection.find({});
  let processed = 0;

  while (await cursor.hasNext()) {
    const doc = await cursor.next();
    processed++;

    // 1. Determine valid password hash
    let canonicalHash = doc.passwordHash || doc.hashedPassword || doc.password;
    if (!isBcryptHash(canonicalHash)) {
      // If it is plaintext or base64, hash it properly with bcrypt
      let plain = canonicalHash;
      try {
        const base64Regex = /^[A-Za-z0-9+/]+={0,2}$/;
        if (base64Regex.test(plain)) {
          plain = Buffer.from(plain, 'base64').toString('utf8');
        }
      } catch (_) {}
      canonicalHash = bcrypt.hashSync(plain || 'DefaultSecure@2026', 10);
      console.log(`  - Migrated non-bcrypt credential to bcrypt for ${doc[idField] || doc._id}`);
    }

    // 2. Canonicalize name
    const canonicalName = doc.fullName || doc.name || 'Workforce Member';

    // 3. Update document: set canonical fields, unset insecure / redundant fields
    await collection.updateOne(
      { _id: doc._id },
      {
        $set: {
          fullName: canonicalName,
          passwordHash: canonicalHash,
          updatedAt: new Date().toISOString()
        },
        $unset: {
          password: "",
          hashedPassword: "",
          name: ""
        }
      }
    );
    console.log(`  ✓ Successfully sanitized document: ${doc[idField] || doc.employeeId || doc._id}`);
  }

  console.log(`[Sanitize] Finished ${collectionName}: ${processed} documents sanitized.`);
}

async function run() {
  const client = new MongoClient(MONGO_URL);
  try {
    await client.connect();
    console.log('[Sanitize] Connected to MongoDB Atlas:', MONGO_DB_NAME);
    const db = client.db(MONGO_DB_NAME);

    await sanitizeCollection(db, 'delivery_agents', 'agentId');
    await sanitizeCollection(db, 'service_executors', 'operatorId');

    console.log('\n[Sanitize] All workforce MongoDB collections have been sanitized successfully!');
  } catch (error) {
    console.error('[Sanitize] Error occurred during sanitization:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

run();
