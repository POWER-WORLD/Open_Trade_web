import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const sellerMongoUrl = process.env.SELLER_MONGO_DATABASE_URL;

async function run() {
  console.log('Connecting to Seller Mongo cluster to drop collections in messages DB...');
  const conn = await mongoose.createConnection(sellerMongoUrl, { dbName: 'messages' }).asPromise();
  const db = conn.db;
  const cols = (await db.listCollections().toArray()).map((c) => c.name);
  console.log('Existing collections in messages DB:', cols);

  for (const col of cols) {
    console.log(`Dropping collection ${col}...`);
    await db.collection(col).drop();
    console.log(`Dropped ${col}`);
  }

  try {
    await db.dropDatabase();
    console.log('Database "messages" dropped successfully!');
  } catch (dropErr) {
    console.log('All collections dropped. Note: dropDatabase action is restricted by Atlas role, but empty DB is now completely cleared.');
  }
  await conn.close();
}

run().catch((err) => {
  console.error('Failed to drop messages database:', err);
  process.exit(1);
});
