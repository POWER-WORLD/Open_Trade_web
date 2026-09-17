const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const url = process.env.BUYER_MONGO_DATABASE_URL;
const dbName = process.env.BUYER_MONGO_DATABASE_NAME;

async function sync() {
  await mongoose.connect(url, { dbName });
  const col = mongoose.connection.db.collection('shops');
  
  const updates = [
    { shopId: 'shop_goods_techcraft_01', ownerName: 'Aarav Sharma' },
    { shopId: 'shop_goods_urbanvogue_01', ownerName: 'Priya Patel' },
    { shopId: 'shop_service_zenith_01', ownerName: 'Rohan Malhotra' },
    { shopId: 'shop_service_pulseheal_01', ownerName: 'Dr. Ananya Sen' },
    { shopId: 'shop_hybrid_apexev_01', ownerName: 'Vikram Singhania' },
    { shopId: 'shop_hybrid_greenveda_01', ownerName: 'Dr. Meera Nambiar' },
    { shopId: 'SHP-796122-K1A41M', ownerName: 'Naman' }
  ];

  for (const item of updates) {
    const res = await col.updateOne({ shopId: item.shopId }, { $set: { ownerName: item.ownerName } });
    console.log(`Updated ${item.shopId} -> ${item.ownerName} (matched: ${res.matchedCount})`);
  }

  const all = await col.find({}).project({ shopId: 1, spaceName: 1, ownerName: 1, ownerPhotoUrl: 1, sellerId: 1 }).toArray();
  console.log('Final Mongo shops summary:', all);

  await mongoose.disconnect();
}

sync().catch(console.error);
