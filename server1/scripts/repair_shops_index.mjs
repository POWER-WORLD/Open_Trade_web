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

    const resolvedName = doc.shop_name || doc.spaceName || doc.space_name || 'My Shop';
    const rawType = String(doc.shop_type || doc.space_type || doc.spaceType || 'goods').trim().toLowerCase();
    const resolvedType = ['services', 'service', 'service_seller', 'service_provider'].includes(rawType)
      ? 'services'
      : ['hybrid', 'hybrid_seller'].includes(rawType)
        ? 'hybrid_seller'
        : 'goods';
    const resolvedStatus = doc.shop_status || doc.status || 'active';
    const resolvedEmail = doc.business_email || doc.businessEmail || doc.shop_email || null;
    const resolvedPhone = doc.business_phone || doc.businessPhone || doc.shop_phone_number || null;

    console.log(`Synchronizing doc ${doc._id}: Name="${resolvedName}", Type="${resolvedType}", Status="${resolvedStatus}"`);
    await col.updateOne(
      { _id: doc._id },
      {
        $set: {
          sellerId,
          shopId,
          seller_id: sellerId,
          shop_id: shopId,
          shop_name: resolvedName,
          spaceName: resolvedName,
          space_name: resolvedName,
          shop_type: resolvedType,
          space_type: resolvedType,
          spaceType: resolvedType,
          shop_status: resolvedStatus,
          status: resolvedStatus,
          business_email: resolvedEmail,
          businessEmail: resolvedEmail,
          shop_email: resolvedEmail,
          business_phone: resolvedPhone,
          businessPhone: resolvedPhone,
          shop_phone_number: resolvedPhone
        }
      }
    );
  }

  console.log('Done verifying and repairing all shops.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Migration script failed:', err);
  process.exit(1);
});
