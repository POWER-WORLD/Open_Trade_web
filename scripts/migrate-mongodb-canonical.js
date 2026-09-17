import mongoose from 'mongoose';

const MONGO_URI =
  process.env.SELLER_MONGO_DATABASE_URL ||
  'mongodb+srv://seller_user_31:seller_user_31@opentrade-seller.8whrh0v.mongodb.net/opentrade_seller_db?appName=opentrade-seller';

async function runMigration() {
  console.log('Connecting to MongoDB Atlas at opentrade_seller_db...');
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  console.log('\n--- 1. Migrating SHOPS collection ---');
  const shopsCollection = db.collection('shops');
  const shops = await shopsCollection.find({}).toArray();
  console.log(`Found ${shops.length} shop documents.`);

  for (const shop of shops) {
    const storeAddr = shop.storeAddress || shop.store_address || {};
    const updates = {};
    const unsets = {};

    // Canonical fields
    updates.shop_id = shop.shop_id || shop.shopId || String(shop._id);
    updates.seller_id = shop.seller_id || shop.sellerId || '';
    updates.shop_name = shop.shop_name || shop.spaceName || shop.name || '';
    updates.shop_slug = shop.shop_slug || shop.slug || '';
    updates.shop_logo_url = shop.shop_logo_url || shop.shopLogoUrl || shop.logoImage || '';
    updates.shop_banner_url = shop.shop_banner_url || shop.coverBannerImageUrl || shop.bannerImage || '';
    updates.seller_full_name = shop.seller_full_name || shop.ownerName || shop.fullName || '';
    updates.seller_profile_image = shop.seller_profile_image || shop.ownerPhotoUrl || shop.avatar || '';
    updates.shop_description = shop.shop_description || shop.shopDescription || shop.description || '';
    updates.shop_status = shop.shop_status || shop.status || 'active';
    updates.shop_visibility = shop.shop_visibility || shop.visibility || 'public';

    // Address fields
    updates.shop_address = shop.shop_address || storeAddr.street || storeAddr.address || shop.address || '';
    updates.shop_city = shop.shop_city || storeAddr.city || shop.city || '';
    updates.shop_state = shop.shop_state || storeAddr.state || shop.state || '';
    updates.shop_country = shop.shop_country || storeAddr.country || shop.country || 'India';
    updates.shop_pin_code = shop.shop_pin_code || storeAddr.pincode || storeAddr.pinCode || storeAddr.zipCode || '';

    // Contact
    updates.shop_email = shop.shop_email || shop.businessEmail || '';
    updates.shop_phone = shop.shop_phone || shop.businessPhone || '';

    await shopsCollection.updateOne({ _id: shop._id }, { $set: updates });
  }
  console.log(`Shops migration completed.`);

  console.log('\n--- 2. Migrating PRODUCTS collection ---');
  const productsCollection = db.collection('products');
  const products = await productsCollection.find({}).toArray();
  console.log(`Found ${products.length} product documents.`);

  for (const product of products) {
    const attrs = product.attributes || {};
    const updates = {};

    updates.product_id = product.product_id || product.productId || String(product._id);
    updates.shop_id = product.shop_id || product.shopId || '';
    updates.seller_id = product.seller_id || product.sellerId || '';
    updates.product_name = product.product_name || product.productName || product.name || product.title || '';
    updates.product_slug = product.product_slug || product.slug || '';
    updates.product_description = product.product_description || product.description || '';
    updates.product_status = product.product_status || product.status || 'active';
    updates.product_visibility = product.product_visibility || product.visibility || 'public';

    // Price & inventory
    const priceVal = Number(product.product_price || product.price || attrs.sellingPrice || attrs.price || attrs.basePrice || 0);
    updates.product_price = priceVal;
    updates.product_discount_price = Number(product.product_discount_price || product.discountPrice || attrs.discountPrice || attrs.salePrice || priceVal);
    updates.product_stock_quantity = Number(product.product_stock_quantity || product.stockQuantity || product.quantity || attrs.stock || attrs.stockQuantity || 10);

    // Categories
    updates.product_category_id = product.product_category_id || product.category || attrs.category || attrs.sellerType || 'general';
    updates.product_subcategory_id = product.product_subcategory_id || product.subcategory || attrs.subcategory || attrs.sellerSubType || 'general';
    updates.product_brand_id = product.product_brand_id || product.brand || attrs.brand || '';

    // Media
    updates.product_images = Array.isArray(product.product_images) ? product.product_images : (Array.isArray(product.images) ? product.images : []);

    await productsCollection.updateOne({ _id: product._id }, { $set: updates });
  }
  console.log(`Products migration completed.`);

  console.log('\n--- 3. Migrating SERVICES collection ---');
  const servicesCollection = db.collection('services');
  const services = await servicesCollection.find({}).toArray();
  console.log(`Found ${services.length} service documents.`);

  for (const service of services) {
    const updates = {};

    updates.service_id = service.service_id || service.serviceId || String(service._id);
    updates.provider_id = service.provider_id || service.shopId || '';
    updates.seller_id = service.seller_id || service.sellerId || '';
    updates.service_name = service.service_name || service.serviceName || service.name || '';
    updates.service_description = service.service_description || service.description || '';
    updates.service_price = Number(service.service_price || service.price || 0);
    updates.service_category_id = service.service_category_id || service.category || 'general';
    updates.service_subcategory_id = service.service_subcategory_id || service.subcategory || 'general';
    updates.service_status = service.service_status || service.status || 'active';
    updates.service_visibility = service.service_visibility || service.visibility || 'public';
    updates.service_images = Array.isArray(service.service_images) ? service.service_images : (Array.isArray(service.images) ? service.images : []);

    await servicesCollection.updateOne({ _id: service._id }, { $set: updates });
  }
  console.log(`Services migration completed.`);

  console.log('\n--- 4. Migrating SERVICE_PROVIDERS collection ---');
  const providersCollection = db.collection('service_providers');
  const providers = await providersCollection.find({}).toArray();
  console.log(`Found ${providers.length} service provider documents.`);

  for (const provider of providers) {
    const updates = {};

    updates.provider_id = provider.provider_id || provider.providerId || String(provider._id);
    updates.seller_id = provider.seller_id || provider.sellerId || '';
    updates.provider_name = provider.provider_name || provider.spaceName || provider.name || '';
    updates.provider_email = provider.provider_email || provider.businessEmail || provider.email || '';
    updates.provider_phone_number = provider.provider_phone_number || provider.businessPhone || provider.phone || '';
    updates.provider_logo_url = provider.provider_logo_url || provider.shopLogoUrl || '';
    updates.provider_banner_url = provider.provider_banner_url || provider.coverBannerImageUrl || '';
    updates.provider_description = provider.provider_description || provider.shopDescription || '';
    updates.provider_status = provider.provider_status || provider.status || 'active';
    updates.provider_experience = Number(provider.provider_experience || provider.experienceYears || (provider.establishedYear ? (new Date().getFullYear() - Number(provider.establishedYear)) : 5));
    updates.provider_rating = Number(provider.provider_rating || 4.8);

    await providersCollection.updateOne({ _id: provider._id }, { $set: updates });
  }
  console.log(`Service Providers migration completed.`);

  console.log('\n--- 5. Migrating REVIEWS collection ---');
  const reviewsCollection = db.collection('reviews');
  const reviews = await reviewsCollection.find({}).toArray();
  console.log(`Found ${reviews.length} review documents.`);

  for (const review of reviews) {
    const updates = {};
    updates.review_id = review.review_id || review.reviewId || String(review._id);
    updates.buyer_id = review.buyer_id || review.buyerId || review.reviewerId || '';
    updates.shop_id = review.shop_id || review.shopId || '';
    updates.review_rating = Number(review.review_rating || review.rating || 5);
    updates.review_title = review.review_title || review.title || '';
    updates.review_description = review.review_description || review.comment || review.description || '';
    updates.review_created_at = review.review_created_at || review.createdAt || new Date();

    await reviewsCollection.updateOne({ _id: review._id }, { $set: updates });
  }
  console.log(`Reviews migration completed.`);

  await mongoose.disconnect();
  console.log('\nAll MongoDB collections successfully migrated to Canonical Naming Standard!');
}

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
