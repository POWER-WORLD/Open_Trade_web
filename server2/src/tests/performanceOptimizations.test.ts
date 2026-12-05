import test from 'node:test';
import assert from 'node:assert/strict';

import { cacheService } from '../config/cache';
import {
  buildCatalogLookupMaps,
  filterAndPaginateItems,
  normalizeTaxonomyValues,
  parseTaxonomyQueryParam,
  toCompactProduct,
  toCompactProvider,
  toCompactService,
  toCompactShop,
} from '../modules/marketplace/marketplace.helpers';
import { deductSellerInventory } from '../modules/orders/inventoryDeductor';

void test('CacheService - single-flight coalescing runs loader once for concurrent misses', async () => {
  cacheService.clearMemory();
  let loaderCalls = 0;

  const loader = async () => {
    loaderCalls += 1;
    await new Promise((resolve) => setTimeout(resolve, 20));
    return { count: 42 };
  };

  const results = await Promise.all([
    cacheService.getOrSet('test:coalesce', 5000, loader),
    cacheService.getOrSet('test:coalesce', 5000, loader),
    cacheService.getOrSet('test:coalesce', 5000, loader),
  ]);

  assert.equal(loaderCalls, 1);
  assert.deepEqual(results, [{ count: 42 }, { count: 42 }, { count: 42 }]);

  // Subsequent call should hit cache without invoking loader
  const cached = await cacheService.getOrSet('test:coalesce', 5000, loader);
  assert.equal(loaderCalls, 1);
  assert.deepEqual(cached, { count: 42 });

  await cacheService.delByPrefix('test:');
  const afterInvalidation = await cacheService.get('test:coalesce');
  assert.equal(afterInvalidation, null);
});

void test('buildCatalogLookupMaps - indexes shops, inventories, policies, and active counts in O(N)', () => {
  const maps = buildCatalogLookupMaps({
    shops: [
      { shop_id: 'SHP-1', seller_id: 'SEL-1' },
      { shop_id: 'SHP-2', provider_id: 'PRV-2', seller_id: 'SEL-2' },
    ],
    products: [
      { product_id: 'PRD-1', shop_id: 'SHP-1', product_status: 'active' },
      { product_id: 'PRD-2', shop_id: 'SHP-1', product_status: 'inactive' },
      { product_id: 'PRD-3', shop_id: 'SHP-1', status: 'published' },
    ],
    inventories: [{ product_id: 'PRD-1', inventory: { inventory_available_quantity: 12 } }],
    services: [
      { service_id: 'SRV-1', provider_id: 'PRV-2', service_status: 'active' },
      { service_id: 'SRV-2', provider_id: 'PRV-2', service_status: 'draft' },
    ],
    policies: [{ service_id: 'SRV-1', pricing: { listPrice: 500 } }],
  });

  assert.equal(maps.productsCountByShopId.get('SHP-1'), 2);
  assert.equal(maps.productsCountByShopId.get('SHP-2'), undefined);
  assert.equal(maps.servicesCountByProviderId.get('PRV-2'), 1);
  assert.equal(maps.inventoryByProductId.get('PRD-1')?.inventory.inventory_available_quantity, 12);
  assert.equal(maps.policyByServiceId.get('SRV-1')?.pricing.listPrice, 500);
  assert.equal(maps.shopById.get('PRV-2')?.seller_id, 'SEL-2');
});

void test('normalizeTaxonomyValues - normalizes single, comma-separated, JSON array, and array values into non-null string[]', () => {
  assert.deepEqual(normalizeTaxonomyValues('electronics', ['general']), ['electronics']);
  assert.deepEqual(normalizeTaxonomyValues('electronics, laptops, Electronics'), ['electronics', 'laptops']);
  assert.deepEqual(normalizeTaxonomyValues('["home", "garden", "home"]'), ['home', 'garden']);
  assert.deepEqual(normalizeTaxonomyValues(['  tech ', '', 'repair']), ['tech', 'repair']);
  assert.deepEqual(normalizeTaxonomyValues(null, ['general']), ['general']);
  assert.deepEqual(normalizeTaxonomyValues(undefined, []), []);
  assert.deepEqual(parseTaxonomyQueryParam(['electronics,mobile', 'laptops']), ['electronics', 'mobile', 'laptops']);
});

void test('filterAndPaginateItems - filters by query/categories/subcategories/shop, sorts, and paginates accurately', () => {
  const items = [
    { id: '1', name: 'Alpha Laptop', categories: ['electronics'], subcategories: ['laptops'], shopId: 'S1', price: 1000, rating: 4.2, createdAt: '2026-01-01T00:00:00Z' },
    { id: '2', name: 'Beta Mouse', categories: ['electronics'], subcategories: ['peripherals'], shopId: 'S1', price: 50, rating: 4.8, createdAt: '2026-01-02T00:00:00Z' },
    { id: '3', name: 'Gamma Desk', categories: ['furniture'], subcategories: ['office'], shopId: 'S2', price: 300, rating: 4.5, createdAt: '2026-01-03T00:00:00Z' },
    { id: '4', name: 'Delta Keyboard', categories: ['electronics', 'gaming'], subcategories: ['peripherals'], shopId: 'S1', price: 150, rating: 4.9, createdAt: '2026-01-04T00:00:00Z' },
  ];

  const page1 = filterAndPaginateItems(
    items,
    { categories: ['electronics'], sort: 'price_asc', page: 1, limit: 2 },
    {
      searchFields: (i) => [i.name, i.categories, i.subcategories],
      categories: (i) => i.categories,
      subcategories: (i) => i.subcategories,
      shopId: (i) => i.shopId,
      price: (i) => i.price,
      rating: (i) => i.rating,
      createdAt: (i) => i.createdAt,
    },
  );

  assert.equal(page1.total, 3);
  assert.equal(page1.totalPages, 2);
  assert.equal(page1.page, 1);
  assert.equal(page1.limit, 2);
  assert.deepEqual(
    page1.items.map((i) => i.id),
    ['2', '4'],
  );

  const multiFilter = filterAndPaginateItems(
    items,
    { categories: ['furniture', 'gaming'], subcategories: ['peripherals'], page: 1, limit: 10 },
    {
      searchFields: (i) => [i.name],
      categories: (i) => i.categories,
      subcategories: (i) => i.subcategories,
    },
  );
  assert.equal(multiFilter.total, 1);
  assert.equal(multiFilter.items[0]?.id, '4');

  const searchResult = filterAndPaginateItems(
    items,
    { q: 'desk', page: 1, limit: 10 },
    { searchFields: (i) => [i.name, i.categories] },
  );
  assert.equal(searchResult.total, 1);
  assert.equal(searchResult.items[0]?.id, '3');
});

void test('compact DTO projections - strip heavy detail payloads while retaining card fields', () => {
  const compactShop = toCompactShop({
    shop_id: 'SHP-1',
    id: 'SHP-1',
    seller_id: 'SEL-1',
    shop_name: 'Tech Store',
    name: 'Tech Store',
    shop_slug: 'tech-store',
    slug: 'tech-store',
    shop_logo_url: 'https://res.cloudinary.com/demo/logo.png',
    shop_banner_url: 'https://res.cloudinary.com/demo/banner.png',
    seller_full_name: 'Alice',
    seller_profile_image: '',
    shop_description: 'Desc',
    shop_address: 'Addr',
    shop_city: 'Mumbai',
    shop_state: 'MH',
    shop_country: 'India',
    shop_pin_code: '400001',
    shop_status: 'published',
    status: 'published',
    description: 'Desc',
    tagline: 'Tech',
    isVerified: true,
    verificationLevel: 'Verified',
    viewMode: 'shop',
    media: { bannerImage: 'b.png', logoImage: 'l.png', gallery: ['g1.png', 'g2.png'] },
    rating: 4.5,
    reviewsCount: 10,
    followersCount: 0,
    wishlistCount: 0,
    categories: ['electronics'],
    subcategories: [],
    tags: [{ name: 'Electronics', color: 'blue' }],
    seller: { avatar: '', name: 'Alice', role: 'goods_seller', experienceYears: 2, userId: 'U1' },
    stats: {
      productsCount: 5,
      yearsInBusiness: 2,
      totalSales: '0',
      ordersCompleted: 3,
      responseRate: 98,
      avgResponseTimeHours: 2,
      repeatCustomerRate: 0,
    },
    business: { registration: 'SEL-1', taxId: 'TAX-1', type: 'goods', established: 2024, certifications: [] },
    contact: { address: '', city: 'Mumbai', country: 'India', email: '', phone: '', hours: '', supportChannels: [] },
    delivery: { deliveryType: ['standard'], estimatedDeliveryDays: '2-4', internationalShipping: false, cashOnDelivery: true },
    policies: { returnPolicy: '30d', shippingPolicy: 'std', cancellationPolicy: 'yes', warrantyPolicy: '1y' },
    badges: ['verified'],
    createdAt: '',
    updatedAt: '',
    sellerUserId: 'U1',
    sellerId: 'SEL-1',
  });

  assert.equal((compactShop as any).policies, undefined);
  assert.equal((compactShop as any).business, undefined);
  assert.deepEqual(compactShop.media?.gallery, []);
  assert.equal(compactShop.shop_name, 'Tech Store');

  const compactProd = toCompactProduct({
    product_id: 'PRD-1',
    id: 'PRD-1',
    shopId: 'SHP-1',
    shop_id: 'SHP-1',
    sellerId: 'SEL-1',
    seller_id: 'SEL-1',
    sellerUserId: 'U1',
    name: 'Laptop',
    product_name: 'Laptop',
    slug: 'laptop',
    product_slug: 'laptop',
    brand: 'Brand',
    categories: ['electronics'],
    subcategories: ['laptops'],
    description: 'Very long description',
    media: { thumbnail: 't.png', images: ['t.png', 't2.png', 't3.png'] },
    product_images: ['t.png', 't2.png', 't3.png'],
    pricing: { currency: 'INR', price: 1000, discountPrice: 900, discountPercent: 10 },
    stock: { inStock: true, quantity: 5, sku: 'SKU-1' },
    specifications: { Model: 'X1' },
    rating: 4.7,
    reviewsCount: 5,
    soldCount: 2,
    shipping: { freeShipping: true, estimatedDays: '2-4' },
    tags: ['electronics'],
    status: 'published',
    createdAt: '',
    updatedAt: '',
  });

  assert.equal(compactProd.product_images?.length, 1);
  assert.equal((compactProd as any).specifications, undefined);
  assert.equal((compactProd as any).description, undefined);

  const compactServ = toCompactService({
    service_id: 'SRV-1',
    id: 'SRV-1',
    providerId: 'PRV-1',
    provider_id: 'PRV-1',
    sellerId: 'SEL-1',
    seller_id: 'SEL-1',
    sellerUserId: 'U1',
    name: 'Repair',
    service_name: 'Repair',
    slug: 'repair',
    categories: ['tech'],
    subcategories: ['repair'],
    description: 'Repair desc',
    media: { thumbnail: 's1.png', images: ['s1.png', 's2.png'] },
    service_images: ['s1.png', 's2.png'],
    pricing: { type: 'fixed', currency: 'INR', basePrice: 500, hourlyRate: 250, inspectionFee: 0 },
    duration: { estimatedMinutes: 60, maxMinutes: 120 },
    availability: { days: ['Mon'], timeSlots: ['09:00'], emergencyAvailable: false },
    serviceAreas: ['Mumbai'],
    rating: 4.8,
    reviewsCount: 4,
    bookingCount: 12,
    tags: ['tech'],
    status: 'published',
    createdAt: '',
    updatedAt: '',
  });
  assert.equal(compactServ.service_images?.length, 1);
  assert.equal((compactServ as any).availability, undefined);

  const compactProv = toCompactProvider({
    provider_id: 'PRV-1',
    id: 'PRV-1',
    seller_id: 'SEL-1',
    sellerId: 'SEL-1',
    sellerUserId: 'U1',
    provider_name: 'FixIt',
    name: 'FixIt',
    slug: 'fixit',
    status: 'active',
    tagline: 'Tech',
    description: 'Desc',
    isVerified: true,
    verificationLevel: 'Verified',
    media: { bannerImage: 'b.png', logoImage: 'l.png', gallery: ['g1.png'] },
    rating: 4.9,
    reviewsCount: 8,
    followersCount: 0,
    bookingCount: 20,
    categories: ['tech'],
    subcategories: [],
    tags: [],
    provider: { avatar: '', name: 'Bob', role: 'service_provider', experienceYears: 3, userId: 'U1' },
    stats: { servicesCount: 2, yearsOfExperience: 3, jobsCompleted: 20, responseRate: 99, avgResponseTimeHours: 1 },
    pricing: { pricingType: 'hourly', currency: 'INR' },
    serviceAreas: ['Mumbai'],
    business: { registration: 'SEL-1', taxId: 'T1', type: 'services', established: 2023, certifications: [] },
    contact: { address: '', city: 'Mumbai', country: 'India', email: '', phone: '', supportChannels: [] },
    availability: { workingDays: ['Mon'], workingHours: '9-6', emergencyAvailable: false },
    policies: { cancellationPolicy: '', reschedulePolicy: '', serviceGuarantee: '' },
    social: { website: '' },
    badges: ['verified'],
  });
  assert.deepEqual(compactProv.media?.gallery, []);
  assert.equal((compactProv as any).policies, undefined);
});

void test('deductSellerInventory - fails closed when MongoDB is disconnected and seller fallback fails', async () => {
  const originalFetch = globalThis.fetch;
  let capturedBody: any = null;

  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    capturedBody = init?.body ? JSON.parse(String(init.body)) : null;
    throw new Error('ECONNREFUSED');
  }) as typeof fetch;

  try {
    const result = await deductSellerInventory([{ product_id: 'PRD-TEST', order_item_quantity: 3 }]);
    assert.equal(result.success, false);
    assert.match(result.message || '', /Unable to verify and reserve product inventory/);
    assert.equal(capturedBody?.items?.[0]?.quantity, 3);
    assert.equal(capturedBody?.items?.[0]?.order_item_quantity, 3);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
