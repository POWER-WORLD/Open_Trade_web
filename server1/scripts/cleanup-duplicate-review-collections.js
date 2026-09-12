import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const mongoUri = process.env.SELLER_MONGO_DATABASE_URL;
const dbName = process.env.SELLER_MONGO_DATABASE_NAME || 'opentrade_seller_db';

async function run() {
  console.log(`Connecting to ${dbName}...`);
  await mongoose.connect(mongoUri, { dbName });
  const db = mongoose.connection.db;

  const collections = (await db.listCollections().toArray()).map((c) => c.name);
  console.log('Existing collections:', collections);

  const redundant = ['reviews_&_ratings', 'reviews_summary'];
  for (const col of redundant) {
    if (collections.includes(col)) {
      console.log(`Dropping ${col}...`);
      await db.collection(col).drop();
      console.log(`Successfully dropped ${col}`);
    }
  }

  await mongoose.disconnect();
  console.log('Done.');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
