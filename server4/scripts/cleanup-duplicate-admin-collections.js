const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const mongoUri = process.env.ADMIN_MONGO_DATABASE_URL;
const dbName = process.env.ADMIN_MONGO_DATABASE_NAME || 'opentrade_admin_db';

async function run() {
  console.log(`Connecting to ${dbName}...`);
  await mongoose.connect(mongoUri, { dbName });
  const db = mongoose.connection.db;

  const collections = (await db.listCollections().toArray()).map((c) => c.name);
  console.log('Existing collections:', collections);

  const redundant = ['Review', 'Product'];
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
