const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, 'server2', '.env') });

const url = process.env.BUYER_MONGO_DATABASE_URL;
const dbName = process.env.BUYER_MONGO_DATABASE_NAME;

console.log('Connecting to Mongo URL:', url);
console.log('DB Name:', dbName);

async function test() {
  await mongoose.connect(url, { dbName });
  console.log('Connected to Mongoose!');
  const db = mongoose.connection.db;

  const activeStatusFilter = {
    status: { $in: ['active', 'published', 'approved'] },
  };

  const [shops, products, inventories, services, policies] = await Promise.all([
    db.collection('shops').find(activeStatusFilter).toArray(),
    db.collection('products').find(activeStatusFilter).toArray(),
    db.collection('price_inventory_management').find({}).toArray(),
    db.collection('services').find(activeStatusFilter).toArray(),
    db.collection('price_policies_management').find({}).toArray(),
  ]);

  console.log('Raw Counts:');
  console.log('Shops:', shops.length);
  console.log('Products:', products.length);
  console.log('Inventories:', inventories.length);
  console.log('Services:', services.length);
  console.log('Policies:', policies.length);

  console.log('\nFirst Shop:', shops[0] ? { shopId: shops[0].shopId, spaceName: shops[0].spaceName, spaceType: shops[0].spaceType, status: shops[0].status } : 'NONE');
  console.log('First Product:', products[0] ? { product_id: products[0].product_id, productName: products[0].productName, status: products[0].status } : 'NONE');
  console.log('First Service:', services[0] ? { service_id: services[0].service_id, serviceName: services[0].serviceName, status: services[0].status } : 'NONE');

  await mongoose.disconnect();
}

test().catch(console.error);
