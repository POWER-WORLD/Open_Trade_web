import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(ROOT_DIR, 'server1', '.env') });
dotenv.config({ path: path.join(ROOT_DIR, 'server2', '.env') });
dotenv.config({ path: path.join(ROOT_DIR, 'server3', '.env') });
dotenv.config({ path: path.join(ROOT_DIR, 'server4', '.env') });

const SELLER_MONGO_URI = process.env.SELLER_MONGO_DATABASE_URL ||
  'mongodb+srv://seller_user_31:seller_user_31@opentrade-seller.8whrh0v.mongodb.net/opentrade_seller_db?appName=opentrade-seller';

const BUYER_MONGO_URI = process.env.BUYER_MONGO_DATABASE_URL ||
  'mongodb+srv://seller_user_31:seller_user_31@opentrade-seller.8whrh0v.mongodb.net/opentrade_buyer_db?appName=opentrade-seller';

const WORKFORCE_MONGO_URI = process.env.DELIVERY_MONGO_DATABASE_URL || process.env.WORKFORCE_MONGO_DATABASE_URL ||
  'mongodb+srv://seller_user_31:seller_user_31@opentrade-seller.8whrh0v.mongodb.net/opentrade_workforce_db?appName=opentrade-seller';

const ADMIN_MONGO_URI = process.env.ADMIN_MONGO_DATABASE_URL ||
  'mongodb+srv://seller_user_31:seller_user_31@opentrade-seller.8whrh0v.mongodb.net/opentrade_admin_db?appName=opentrade-seller';

async function migrateSellerDb(client) {
  const db = client.connection.db;
  console.log('[MIGRATE] Standardizing opentrade_seller_db collections...');

  // 1. Shops
  const shopsCol = db.collection('shops');
  const shops = await shopsCol.find({}).toArray();
  for (const s of shops) {
    const storeAddr = s.storeAddress || s.store_address || {};
    const updates = {
      shop_id: s.shop_id || s.shopId || String(s._id),
      seller_id: s.seller_id || s.sellerId || '',
      shop_name: s.shop_name || s.spaceName || s.name || '',
      shop_slug: s.shop_slug || s.slug || '',
      shop_logo_url: s.shop_logo_url || s.shopLogoUrl || s.logoImage || '',
      shop_banner_url: s.shop_banner_url || s.coverBannerImageUrl || s.bannerImage || '',
      shop_description: s.shop_description || s.shopDescription || s.description || '',
      shop_address: s.shop_address || storeAddr.street || storeAddr.address || s.address || '',
      shop_city: s.shop_city || storeAddr.city || s.city || '',
      shop_state: s.shop_state || storeAddr.state || s.state || '',
      shop_country: s.shop_country || storeAddr.country || s.country || 'India',
      shop_pin_code: s.shop_pin_code || storeAddr.pincode || storeAddr.pinCode || storeAddr.zipCode || '',
      shop_email: s.shop_email || s.businessEmail || '',
      shop_phone_number: s.shop_phone_number || s.businessPhone || s.phone || '',
      shop_status: s.shop_status || s.status || 'active',
      shop_visibility: s.shop_visibility || s.visibility || 'public'
    };
    await shopsCol.updateOne({ _id: s._id }, { $set: updates });
  }
  console.log(` -> Shops: ${shops.length} documents updated.`);

  // 2. Products
  const productsCol = db.collection('products');
  const products = await productsCol.find({}).toArray();
  for (const p of products) {
    const attrs = p.attributes || {};
    const priceVal = Number(p.product_price || p.price || attrs.sellingPrice || attrs.price || 0);
    const updates = {
      product_id: p.product_id || p.productId || String(p._id),
      shop_id: p.shop_id || p.shopId || '',
      seller_id: p.seller_id || p.sellerId || '',
      product_name: p.product_name || p.productName || p.name || p.title || '',
      product_slug: p.product_slug || p.slug || '',
      product_description: p.product_description || p.description || '',
      product_price: priceVal,
      product_discount_price: Number(p.product_discount_price || p.discountPrice || attrs.discountPrice || priceVal),
      product_stock_quantity: Number(p.product_stock_quantity || p.stockQuantity || p.quantity || attrs.stock || 10),
      product_category_id: p.product_category_id || p.category || attrs.category || 'general',
      product_subcategory_id: p.product_subcategory_id || p.subcategory || attrs.subcategory || 'general',
      product_brand_id: p.product_brand_id || p.brand || attrs.brand || '',
      product_images: Array.isArray(p.product_images) ? p.product_images : (Array.isArray(p.images) ? p.images : []),
      product_status: p.product_status || p.status || 'active',
      product_visibility: p.product_visibility || p.visibility || 'public'
    };
    await productsCol.updateOne({ _id: p._id }, { $set: updates });
  }
  console.log(` -> Products: ${products.length} documents updated.`);

  // 3. Inventory
  const invCol = db.collection('inventory');
  const invItems = await invCol.find({}).toArray();
  for (const inv of invItems) {
    const avail = Number(inv.inventory_available_quantity ?? inv.available_stock ?? inv.availableStock ?? 0);
    const reserved = Number(inv.inventory_reserved_quantity ?? inv.reserved_stock ?? inv.reservedStock ?? 0);
    const updates = {
      inventory_id: inv.inventory_id || String(inv._id),
      shop_id: inv.shop_id || '',
      product_id: inv.product_id || '',
      inventory_available_quantity: avail,
      inventory_reserved_quantity: reserved,
      inventory_quantity: avail + reserved,
      inventory_reorder_level: Number(inv.inventory_reorder_level ?? inv.reorder_level ?? 0)
    };
    await invCol.updateOne({ _id: inv._id }, { $set: updates });
  }
  console.log(` -> Inventory: ${invItems.length} documents updated.`);

  // 4. Coupons
  const couponCol = db.collection('coupons');
  const coupons = await couponCol.find({}).toArray();
  for (const c of coupons) {
    const updates = {
      coupon_id: c.coupon_id || String(c._id),
      shop_id: c.shop_id || '',
      coupon_code: c.coupon_code || c.code || '',
      coupon_description: c.coupon_description || c.description || '',
      coupon_discount_type: c.coupon_discount_type || c.discountType || 'percentage',
      coupon_discount_value: Number(c.coupon_discount_value ?? c.discountValue ?? 0),
      coupon_min_order_amount: Number(c.coupon_min_order_amount ?? c.minOrderAmount ?? 0),
      coupon_max_discount_amount: Number(c.coupon_max_discount_amount ?? c.maxDiscountAmount ?? 0),
      coupon_usage_limit: Number(c.coupon_usage_limit ?? c.usageLimit ?? 100),
      coupon_used_count: Number(c.coupon_used_count ?? c.usedCount ?? 0),
      coupon_valid_from: c.coupon_valid_from || c.validFrom || new Date(),
      coupon_valid_until: c.coupon_valid_until || c.validUntil || new Date(Date.now() + 30*86400000),
      coupon_status: c.coupon_status || c.status || 'active'
    };
    await couponCol.updateOne({ _id: c._id }, { $set: updates });
  }
  console.log(` -> Coupons: ${coupons.length} documents updated.`);
}

async function migrateWorkforceDb(client) {
  const db = client.connection.db;
  console.log('[MIGRATE] Standardizing opentrade_workforce_db collections...');

  // 1. Delivery Agents
  const agentsCol = db.collection('delivery_agents');
  const agents = await agentsCol.find({}).toArray();
  for (const a of agents) {
    const updates = {
      delivery_id: a.delivery_id || a.agent_id || a.agentId || String(a._id),
      delivery_full_name: a.delivery_full_name || a.fullName || a.name || '',
      delivery_email: a.delivery_email || a.email || '',
      delivery_phone_number: a.delivery_phone_number || a.phone || '',
      delivery_vehicle_type: a.delivery_vehicle_type || a.vehicleType || 'bike',
      delivery_vehicle_number: a.delivery_vehicle_number || a.vehicleNumber || '',
      delivery_status: a.delivery_status || a.status || 'active',
      delivery_is_available: Boolean(a.delivery_is_available ?? a.isAvailable ?? false),
      delivery_latitude: a.delivery_latitude || a.currentLatitude || a.current_latitude || null,
      delivery_longitude: a.delivery_longitude || a.currentLongitude || a.current_longitude || null
    };
    await agentsCol.updateOne({ _id: a._id }, { $set: updates });
  }
  console.log(` -> Delivery Agents: ${agents.length} documents updated.`);

  // 2. Active Deliveries
  const activeCol = db.collection('active_deliveries');
  const activeList = await activeCol.find({}).toArray();
  for (const ad of activeList) {
    const updates = {
      delivery_id: ad.delivery_id || ad.agent_id || String(ad._id),
      delivery_latitude: ad.delivery_latitude || ad.current_latitude || ad.currentLatitude || null,
      delivery_longitude: ad.delivery_longitude || ad.current_longitude || ad.currentLongitude || null
    };
    await activeCol.updateOne({ _id: ad._id }, { $set: updates });
  }
  console.log(` -> Active Deliveries: ${activeList.length} documents updated.`);
}

async function runMasterMigration() {
  console.log('================================================================================');
  console.log('           OPENTRADE MASTER ENTERPRISE MONGODB CANONICAL MIGRATION              ');
  console.log('================================================================================\n');

  try {
    const sellerConn = await mongoose.createConnection(SELLER_MONGO_URI).asPromise();
    await migrateSellerDb(sellerConn);
    await sellerConn.close();

    const workforceConn = await mongoose.createConnection(WORKFORCE_MONGO_URI).asPromise();
    await migrateWorkforceDb(workforceConn);
    await workforceConn.close();

    console.log('\n================================================================================');
    console.log(' MongoDB Canonical Migration Completed Successfully Across Clusters!          ');
    console.log('================================================================================\n');
  } catch (err) {
    console.error('Migration error:', err.message);
  }
}

if (process.argv[1] && process.argv[1].endsWith('mongo_canonical_standardization.js')) {
  runMasterMigration().catch((err) => {
    console.error('Fatal Migration Error:', err);
    process.exit(1);
  });
}
