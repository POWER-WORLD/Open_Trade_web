import { connectMongo } from '../src/config/mongo.js';
import mongoose from 'mongoose';

async function main() {
  await connectMongo();
  const db = mongoose.connection.db;
  const col = db.collection('shops');

  const docs = await col.find({}).toArray();
  console.log(`Found ${docs.length} shops in collection`);

  for (const doc of docs) {
    const sellerId = doc.seller_id || doc.sellerId;
    const shopId = doc.shop_id || doc.shopId;
    if (!sellerId || !shopId) {
      console.log(`Doc ${doc._id} has no seller/shop id, skipping`);
      continue;
    }

    if (!doc.sellerId || !doc.shopId || !doc.seller_id || !doc.shop_id) {
      console.log(`Updating doc ${doc._id} to ensure all ID fields are populated (${sellerId}, ${shopId})`);
      await col.updateOne(
        { _id: doc._id },
        {
          $set: {
            sellerId,
            shopId,
            seller_id: sellerId,
            shop_id: shopId
          }
        }
      );
    }
  }

  // Also check if index sellerId_1 should be sparse
  console.log('Done verifying and repairing shops.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Migration script failed:', err);
  process.exit(1);
});
