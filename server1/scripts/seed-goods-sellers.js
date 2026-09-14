import 'dotenv/config';
import mongoose from 'mongoose';

const SELLER_MONGO_URL = process.env.SELLER_MONGO_DATABASE_URL;
const SELLER_DB_NAME = process.env.SELLER_MONGO_DATABASE_NAME || 'opentrade_seller_db';

const shopsData = [
  {
    sellerId: 'seller_goods_techcraft',
    shopId: 'shop_goods_techcraft_01',
    spaceName: 'TechCraft Electronics & Audio',
    spaceType: 'goods',
    categories: ['business_seller'],
    subcategories: ['electronics', 'consumer_goods'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=1600&q=80',
    ownerPhotoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    shopImages: [
      'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1593344484962-796055d4a3a4?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=800&q=80'
    ],
    shopDescription: 'Premier electronics and audiophile destination offering verified high-performance ANC headphones, mechanical keyboards, studio microphones, and smart home gadgets with authentic brand warranties.',
    establishedYear: 2019,
    businessEmail: 'business@techcraftelectronics.com',
    businessPhone: '+919876543210',
    customerSupportNumber: '+918041234567',
    locationType: 'both',
    storeAddress: {
      addressLine1: 'Unit 204, Brigade Tech Park',
      addressLine2: 'ITPL Main Road, Whitefield',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560066',
      country: 'India',
      fullAddress: 'Unit 204, Brigade Tech Park, ITPL Main Road, Whitefield, Bengaluru, Karnataka 560066, India'
    },
    operatingHours: {
      monday: { open: '09:30', close: '20:30', closed: false },
      tuesday: { open: '09:30', close: '20:30', closed: false },
      wednesday: { open: '09:30', close: '20:30', closed: false },
      thursday: { open: '09:30', close: '20:30', closed: false },
      friday: { open: '09:30', close: '20:30', closed: false },
      saturday: { open: '10:00', close: '20:00', closed: false },
      sunday: { open: '10:30', close: '18:00', closed: false }
    },
    holidayMode: false,
    status: 'active'
  },
  {
    sellerId: 'seller_goods_urbanvogue',
    shopId: 'shop_goods_urbanvogue_01',
    spaceName: 'Urban Vogue Apparel & Lifestyle',
    spaceType: 'goods',
    categories: ['manufacturer'],
    subcategories: ['fashion', 'home_decor'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80',
    ownerPhotoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80',
    shopImages: [
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80'
    ],
    shopDescription: 'Contemporary fashion label and sustainable garment manufacturer specializing in breathable organic linens, unisex modern streetwear, and artisan handcrafted accessories.',
    establishedYear: 2017,
    businessEmail: 'contact@urbanvogueapparel.com',
    businessPhone: '+919876543211',
    customerSupportNumber: '+912226457890',
    locationType: 'both',
    storeAddress: {
      addressLine1: 'Studio 12, Laxmi Industrial Estate',
      addressLine2: 'New Link Road, Andheri West',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400053',
      country: 'India',
      fullAddress: 'Studio 12, Laxmi Industrial Estate, New Link Road, Andheri West, Mumbai, Maharashtra 400053, India'
    },
    operatingHours: {
      monday: { open: '10:00', close: '21:00', closed: false },
      tuesday: { open: '10:00', close: '21:00', closed: false },
      wednesday: { open: '10:00', close: '21:00', closed: false },
      thursday: { open: '10:00', close: '21:00', closed: false },
      friday: { open: '10:00', close: '21:00', closed: false },
      saturday: { open: '10:00', close: '21:00', closed: false },
      sunday: { open: '11:00', close: '19:00', closed: false }
    },
    holidayMode: false,
    status: 'active'
  }
];

const shippingSettingsData = [
  {
    seller_id: 'seller_goods_techcraft',
    free_shipping_threshold: 999,
    flat_rate: 49,
    handling_fee: 0,
    origin_address: {
      street: 'Unit 204, Brigade Tech Park, ITPL Main Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      zip: '560066'
    },
    shipping_zones: [
      { name: 'Domestic Express', rate: 99, estimated_days: '1-2 business days', countries: ['India'] },
      { name: 'Domestic Standard', rate: 49, estimated_days: '3-5 business days', countries: ['India'] }
    ],
    package_sizes: [
      { name: 'Small Electronics Box', length: 20, width: 15, height: 8, max_weight: 2 },
      { name: 'Medium Carton', length: 35, width: 25, height: 15, max_weight: 5 }
    ]
  },
  {
    seller_id: 'seller_goods_urbanvogue',
    free_shipping_threshold: 1499,
    flat_rate: 60,
    handling_fee: 0,
    origin_address: {
      street: 'Studio 12, Laxmi Industrial Estate, New Link Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      zip: '400053'
    },
    shipping_zones: [
      { name: 'Express Courier', rate: 120, estimated_days: '1-2 business days', countries: ['India'] },
      { name: 'Standard Surface', rate: 60, estimated_days: '3-5 business days', countries: ['India'] }
    ],
    package_sizes: [
      { name: 'Garment Polybag', length: 30, width: 25, height: 5, max_weight: 1 },
      { name: 'Apparel Box', length: 40, width: 30, height: 12, max_weight: 3 }
    ]
  }
];

const productsData = [
  // TechCraft Products
  {
    product_id: 'prod_tc_anc_01',
    shopId: 'shop_goods_techcraft_01',
    productName: 'ProSonic ANC Wireless Headphones Max',
    description: 'Flagship Active Noise Cancelling over-ear wireless headphones with 45-hour battery life, high-res audio certified 40mm beryllium drivers, and multipoint Bluetooth 5.3 connectivity.',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'TechCraft ProSonic',
      color: 'Matte Obsidian Black',
      connectivity: 'Bluetooth 5.3 + 3.5mm Aux',
      warranty: '2 Years Manufacturer Replacement Warranty',
      sellerType: 'business_seller',
      category: 'electronics',
      subcategory: 'consumer_goods'
    }
  },
  {
    product_id: 'prod_tc_kb_02',
    shopId: 'shop_goods_techcraft_01',
    productName: 'ApexForge RGB Mechanical Gaming Keyboard (Hot-swappable)',
    description: '75% compact wireless mechanical keyboard equipped with pre-lubed linear switches, gasket mounted acoustics, south-facing per-key RGB, and CNC anodized aluminum chassis.',
    images: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'ApexForge',
      layout: '75% Compact (82 Keys)',
      switchType: 'Custom Linear Lubed Switches',
      rgbLighting: 'Per-key ARGB 16.8M Colors',
      sellerType: 'business_seller',
      category: 'electronics',
      subcategory: 'consumer_goods'
    }
  },
  {
    product_id: 'prod_tc_cam_03',
    shopId: 'shop_goods_techcraft_01',
    productName: 'UltraStream Pro 4K Studio Webcam & Integrated Ring Light',
    description: 'Ultra HD 4K 60fps streaming and conference webcam with Sony STARVIS sensor, dual noise-cancelling microphones, magnetic privacy shutter, and built-in adjustable bi-color ring light.',
    images: [
      'https://images.unsplash.com/photo-1585338107529-13afc5f02586?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'UltraStream',
      resolution: '4K Ultra HD (3840x2160 @ 60fps)',
      fov: '90 Degree Wide Angle with Autofocus',
      sellerType: 'business_seller',
      category: 'electronics',
      subcategory: 'consumer_goods'
    }
  },

  // Urban Vogue Products
  {
    product_id: 'prod_uv_linen_01',
    shopId: 'shop_goods_urbanvogue_01',
    productName: 'Organic Linen Oversized Relaxed Resort Shirt',
    description: 'Tailored from 100% GOTS-certified European organic flax linen. Lightweight, breathable, moisture-wicking silhouette with mother-of-pearl buttons and relaxed camp collar.',
    images: [
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'Urban Vogue',
      material: '100% Pure Organic Linen',
      fit: 'Relaxed Resort Fit',
      care: 'Machine wash cold delicate, hang dry',
      sellerType: 'manufacturer',
      category: 'fashion',
      subcategory: 'home_decor'
    }
  },
  {
    product_id: 'prod_uv_hoodie_02',
    shopId: 'shop_goods_urbanvogue_01',
    productName: 'Heavyweight French Terry Streetwear Hoodie (480 GSM)',
    description: 'Luxury heavyweight 480 GSM French Terry cotton hoodie. Double-lined crossover hood without drawstrings, dropped shoulders, and pre-shrunk vintage enzyme wash for ultra-soft hand feel.',
    images: [
      'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'Urban Vogue Street',
      weight: '480 GSM French Terry',
      material: '100% Combed Compact Cotton',
      color: 'Vintage Charcoal Wash',
      sellerType: 'manufacturer',
      category: 'fashion',
      subcategory: 'fashion'
    }
  },
  {
    product_id: 'prod_uv_scarf_03',
    shopId: 'shop_goods_urbanvogue_01',
    productName: 'Artisan Handcrafted Pure Silk Jacquard Scarf',
    description: 'Exquisite mulberry silk scarf handcrafted on traditional jacquard looms. Features geometric botanical motifs, hand-rolled edges, and a lustrous double-sided drape.',
    images: [
      'https://images.unsplash.com/photo-1607522370275-f14206abe5d3?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      brand: 'Urban Vogue Artisan',
      material: '100% Mulberry Silk',
      dimensions: '90cm x 90cm',
      craftsmanship: 'Hand-rolled edges, Artisan Woven',
      sellerType: 'manufacturer',
      category: 'fashion',
      subcategory: 'home_decor'
    }
  }
];

const priceInventoryData = [
  // TechCraft
  {
    shopId: 'shop_goods_techcraft_01',
    productId: 'prod_tc_anc_01',
    pricing: {
      currency: 'INR',
      listPrice: 8499,
      salePrice: 6999,
      costPrice: 4200,
      taxRate: 18,
      discountType: 'flat',
      discountValue: 1500
    },
    inventory: {
      availableStock: 45,
      reservedStock: 3,
      incomingStock: 30,
      reorderLevel: 10,
      safetyStock: 5,
      allowBackorder: false,
      minOrderQty: 1,
      maxOrderQty: 5
    },
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_goods_techcraft_01',
    productId: 'prod_tc_kb_02',
    pricing: {
      currency: 'INR',
      listPrice: 5499,
      salePrice: 4299,
      costPrice: 2600,
      taxRate: 18,
      discountType: 'flat',
      discountValue: 1200
    },
    inventory: {
      availableStock: 78,
      reservedStock: 2,
      incomingStock: 50,
      reorderLevel: 15,
      safetyStock: 8,
      allowBackorder: false,
      minOrderQty: 1,
      maxOrderQty: 4
    },
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_goods_techcraft_01',
    productId: 'prod_tc_cam_03',
    pricing: {
      currency: 'INR',
      listPrice: 4999,
      salePrice: 3799,
      costPrice: 2100,
      taxRate: 18,
      discountType: 'percentage',
      discountValue: 24
    },
    inventory: {
      availableStock: 32,
      reservedStock: 1,
      incomingStock: 20,
      reorderLevel: 8,
      safetyStock: 4,
      allowBackorder: false,
      minOrderQty: 1,
      maxOrderQty: 3
    },
    status: 'active',
    updatedBy: 'system_seed'
  },

  // Urban Vogue
  {
    shopId: 'shop_goods_urbanvogue_01',
    productId: 'prod_uv_linen_01',
    pricing: {
      currency: 'INR',
      listPrice: 2999,
      salePrice: 2199,
      costPrice: 950,
      taxRate: 12,
      discountType: 'flat',
      discountValue: 800
    },
    inventory: {
      availableStock: 110,
      reservedStock: 5,
      incomingStock: 60,
      reorderLevel: 25,
      safetyStock: 15,
      allowBackorder: true,
      minOrderQty: 1,
      maxOrderQty: 10
    },
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_goods_urbanvogue_01',
    productId: 'prod_uv_hoodie_02',
    pricing: {
      currency: 'INR',
      listPrice: 3899,
      salePrice: 2899,
      costPrice: 1300,
      taxRate: 12,
      discountType: 'flat',
      discountValue: 1000
    },
    inventory: {
      availableStock: 65,
      reservedStock: 4,
      incomingStock: 40,
      reorderLevel: 15,
      safetyStock: 10,
      allowBackorder: true,
      minOrderQty: 1,
      maxOrderQty: 5
    },
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_goods_urbanvogue_01',
    productId: 'prod_uv_scarf_03',
    pricing: {
      currency: 'INR',
      listPrice: 1999,
      salePrice: 1499,
      costPrice: 620,
      taxRate: 12,
      discountType: 'flat',
      discountValue: 500
    },
    inventory: {
      availableStock: 40,
      reservedStock: 0,
      incomingStock: 25,
      reorderLevel: 10,
      safetyStock: 5,
      allowBackorder: false,
      minOrderQty: 1,
      maxOrderQty: 8
    },
    status: 'active',
    updatedBy: 'system_seed'
  }
];

const skuData = [
  { shopId: 'shop_goods_techcraft_01', productId: 'prod_tc_anc_01', skuCode: 'TC-ANC-MAX-BLK', barcode: '8904567890123', hsnCode: '85183000', gtin: '08904567890123', internalReference: 'TC-HEADPHONE-ANC-01', status: 'active', updatedBy: 'system_seed' },
  { shopId: 'shop_goods_techcraft_01', productId: 'prod_tc_kb_02', skuCode: 'TC-KB-AF75-LUB', barcode: '8904567890124', hsnCode: '84716040', gtin: '08904567890124', internalReference: 'TC-KEYBOARD-RGB-02', status: 'active', updatedBy: 'system_seed' },
  { shopId: 'shop_goods_techcraft_01', productId: 'prod_tc_cam_03', skuCode: 'TC-CAM-4K60-LED', barcode: '8904567890125', hsnCode: '85258900', gtin: '08904567890125', internalReference: 'TC-WEBCAM-4K-03', status: 'active', updatedBy: 'system_seed' },
  { shopId: 'shop_goods_urbanvogue_01', productId: 'prod_uv_linen_01', skuCode: 'UV-LIN-SHIRT-M', barcode: '8907890123456', hsnCode: '62052000', gtin: '08907890123456', internalReference: 'UV-SHIRT-LINEN-01', status: 'active', updatedBy: 'system_seed' },
  { shopId: 'shop_goods_urbanvogue_01', productId: 'prod_uv_hoodie_02', skuCode: 'UV-HD-480-BLK-L', barcode: '8907890123457', hsnCode: '61102000', gtin: '08907890123457', internalReference: 'UV-HOODIE-FTERRY-02', status: 'active', updatedBy: 'system_seed' },
  { shopId: 'shop_goods_urbanvogue_01', productId: 'prod_uv_scarf_03', skuCode: 'UV-SCF-SILK-JAC', barcode: '8907890123458', hsnCode: '62141000', gtin: '08907890123458', internalReference: 'UV-SCARF-SILK-03', status: 'active', updatedBy: 'system_seed' }
];

async function seedMongo() {
  console.log(`Connecting to MongoDB at: ${SELLER_DB_NAME}...`);
  await mongoose.connect(SELLER_MONGO_URL, {
    dbName: SELLER_DB_NAME,
    serverSelectionTimeoutMS: 15000
  });

  const db = mongoose.connection.db;
  console.log('MongoDB connected successfully. Seeding collections...\n');

  // 1. Seed Shops
  console.log('--- 1. Seeding Shops (`shops`) ---');
  for (const shop of shopsData) {
    const res = await db.collection('shops').updateOne(
      { sellerId: shop.sellerId },
      { $set: { ...shop, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Shop "${shop.spaceName}" (${shop.shopId}) - Upserted`);
  }

  // 2. Seed Shipping Settings
  console.log('\n--- 2. Seeding Shipping Settings (`shipping_settings`) ---');
  for (const ship of shippingSettingsData) {
    await db.collection('shipping_settings').updateOne(
      { seller_id: ship.seller_id },
      { $set: { ...ship, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Shipping settings for seller "${ship.seller_id}" - Upserted`);
  }

  // 3. Seed Products
  console.log('\n--- 3. Seeding Products (`products`) ---');
  for (const prod of productsData) {
    await db.collection('products').updateOne(
      { product_id: prod.product_id },
      { $set: { ...prod, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Product "${prod.productName}" (${prod.product_id}) - Upserted`);
  }

  // 4. Seed Price & Inventory Management
  console.log('\n--- 4. Seeding Price & Inventory (`price_inventory_management`) ---');
  for (const pi of priceInventoryData) {
    await db.collection('price_inventory_management').updateOne(
      { shopId: pi.shopId, productId: pi.productId },
      { $set: { ...pi, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Price & Inventory for ${pi.productId} (Sale: ₹${pi.pricing.salePrice}, Stock: ${pi.inventory.availableStock}) - Upserted`);
  }

  // 5. Seed SKU Management
  console.log('\n--- 5. Seeding SKU Management (`sku_management`) ---');
  for (const sku of skuData) {
    await db.collection('sku_management').updateOne(
      { shopId: sku.shopId, productId: sku.productId },
      { $set: { ...sku, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ SKU "${sku.skuCode}" for ${sku.productId} - Upserted`);
  }

  console.log('\n=============================================');
  console.log('MongoDB Seeding Completed Successfully!');
  console.log('=============================================');
  await mongoose.disconnect();
}

seedMongo().catch(err => {
  console.error('MongoDB Seeding Failed:', err);
  process.exit(1);
});
