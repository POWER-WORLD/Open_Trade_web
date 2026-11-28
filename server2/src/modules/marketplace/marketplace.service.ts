import mongoose from 'mongoose';

import { prisma, pgPool, connectMongoWithRetry } from '../../config/db';
import { cacheService } from '../../config/cache';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { AppError } from '../../utils/appError';
import {
  buildCatalogLookupMaps,
  filterAndPaginateItems,
  toCompactProduct,
  toCompactProvider,
  toCompactService,
  toCompactShop,
  type CatalogQueryParams,
  type PaginatedResult,
} from './marketplace.helpers';


// --- Re-export Types for Backward Compatibility ---
export type ShopTag = {
  name: string;
  color: string;
};

export type ShopData = {
  // Canonical fields (SSOT)
  shop_id?: string;
  seller_id?: string;
  shop_name?: string;
  shop_slug?: string;
  shop_logo_url?: string;
  shop_banner_url?: string;
  seller_full_name?: string;
  seller_profile_image?: string;
  shop_description?: string;
  shop_address?: string;
  shop_city?: string;
  shop_state?: string;
  shop_country?: string;
  shop_pin_code?: string;
  shop_status?: string;
  shop_visibility?: string;

  // Projection / UI properties
  id: string;
  slug: string;
  name: string;
  status: string;
  description: string;
  tagline: string;
  isVerified: boolean;
  verificationLevel: string;
  viewMode: 'shop' | 'serviceProvider';
  media: {
    bannerImage: string;
    logoImage: string;
    gallery: string[];
  };
  rating: number;
  reviewsCount: number;
  followersCount: number;
  wishlistCount: number;
  seller_space_categories: string[];
  seller_space_subcategories: string[];
  tags: ShopTag[];
  seller: {
    avatar: string;
    name: string;
    role: string;
    experienceYears: number;
    userId: string;
  };
  stats: {
    productsCount: number;
    yearsInBusiness: number;
    totalSales: string;
    ordersCompleted: number;
    responseRate: number;
    avgResponseTimeHours: number;
    repeatCustomerRate: number;
  };
  business: {
    registration: string;
    taxId: string;
    type: string;
    established: number;
    certifications: string[];
  };
  contact: {
    address: string;
    city: string;
    country: string;
    email: string;
    phone: string;
    hours: string;
    supportChannels: string[];
  };
  delivery: {
    deliveryType: string[];
    estimatedDeliveryDays: string;
    internationalShipping: boolean;
    cashOnDelivery: boolean;
  };
  policies: {
    returnPolicy: string;
    shippingPolicy: string;
    cancellationPolicy: string;
    warrantyPolicy: string;
  };
  badges: string[];
  createdAt: string;
  updatedAt: string;
  sellerUserId: string;
  sellerId: string;
};

export type ProductData = {
  // Canonical fields (SSOT)
  product_id?: string;
  shop_id?: string;
  seller_id?: string;
  product_name?: string;
  product_slug?: string;
  product_description?: string;
  product_price?: number;
  product_discount_price?: number;
  product_category_id?: string;
  product_subcategory_id?: string;
  product_brand_id?: string;
  product_status?: string;
  product_visibility?: string;
  product_stock_quantity?: number;
  product_images?: string[];

  // Projection / UI properties
  id: string;
  shopId: string;
  sellerId: string;
  sellerUserId: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  subCategory: string;
  description: string;
  media: {
    thumbnail: string;
    images: string[];
  };
  pricing: {
    currency: string;
    price: number;
    discountPrice: number;
    discountPercent: number;
  };
  stock: {
    inStock: boolean;
    quantity: number;
    sku: string;
  };
  variants?: Array<{
    name: string;
    options: string[];
  }>;
  specifications?: Record<string, string>;
  rating: number;
  reviewsCount: number;
  soldCount: number;
  shipping: {
    freeShipping: boolean;
    estimatedDays: string;
  };
  warranty?: string;
  tags: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type ServiceData = {
  // Canonical fields (SSOT)
  service_id?: string;
  provider_id?: string;
  seller_id?: string;
  service_name?: string;
  service_description?: string;
  service_price?: number;
  service_category_id?: string;
  service_subcategory_id?: string;
  service_status?: string;
  service_visibility?: string;
  service_images?: string[];

  // Projection / UI properties
  id: string;
  providerId: string;
  sellerId: string;
  sellerUserId: string;
  name: string;
  slug: string;
  category: string;
  subCategory: string;
  description: string;
  media: {
    thumbnail: string;
    images: string[];
  };
  pricing: {
    type: string;
    currency: string;
    basePrice: number;
    listPrice?: number;
    salePrice?: number;
    hourlyRate: number;
    inspectionFee: number;
    discountPercent?: number;
  };
  duration: {
    estimatedMinutes: number;
    maxMinutes: number;
  };
  availability: {
    days: string[];
    timeSlots: string[];
    emergencyAvailable: boolean;
  };
  serviceAreas: string[];
  features?: string[];
  requirements?: string[];
  process?: string[];
  rating: number;
  reviewsCount: number;
  bookingCount: number;
  tags: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type ServiceProviderData = {
  // Canonical fields (SSOT)
  provider_id?: string;
  seller_id?: string;
  provider_name?: string;
  provider_email?: string;
  provider_phone_number?: string;
  provider_logo_url?: string;
  provider_banner_url?: string;
  provider_description?: string;
  provider_experience?: number;
  provider_rating?: number;
  provider_status?: string;

  // Projection / UI properties
  id: string;
  name: string;
  slug: string;
  status: string;
  tagline: string;
  description: string;
  isVerified: boolean;
  verificationLevel: string;
  media: {
    bannerImage: string;
    logoImage: string;
    gallery: string[];
  };
  rating: number;
  reviewsCount: number;
  followersCount: number;
  bookingCount: number;
  seller_space_categories: string[];
  seller_space_subcategories: string[];
  tags: Array<{ name: string; color: string }>;
  provider: {
    avatar: string;
    name: string;
    role: string;
    experienceYears: number;
    userId: string;
  };
  stats: {
    servicesCount: number;
    yearsOfExperience: number;
    jobsCompleted: number;
    responseRate: number;
    avgResponseTimeHours: number;
  };
  pricing: {
    pricingType: string;
    currency: string;
  };
  serviceAreas: string[];
  business: {
    registration: string;
    taxId: string;
    type: string;
    established: number;
    certifications: string[];
  };
  contact: {
    address: string;
    city: string;
    country: string;
    email: string;
    phone: string;
    supportChannels: string[];
  };
  availability: {
    workingDays: string[];
    workingHours: string;
    emergencyAvailable: boolean;
  };
  policies: {
    cancellationPolicy: string;
    reschedulePolicy: string;
    serviceGuarantee: string;
  };
  social: {
    website: string;
  };
  badges: string[];
  sellerUserId: string;
  sellerId: string;
};

// --- Dynamic Review / Rating Aggregation Helper ---
async function getReviewsSummary(entityType: string, entityId: string): Promise<{ averageRating: number; totalReviews: number }> {
  try {
    const db = mongoose.connection.db;
    if (!db) {
      return { averageRating: 0, totalReviews: 0 };
    }
    const targetType = String(entityType || '').trim().toLowerCase();
    const id = String(entityId || '').trim();
    if (!id) {
      return { averageRating: 0, totalReviews: 0 };
    }

    const aggregationResult = await db.collection('reviews').aggregate([
      {
        $match: {
          $and: [
            {
              $or: [
                { review_status: 'published' },
                { status: 'published' },
                { $and: [{ review_status: { $exists: false } }, { status: { $exists: false } }] },
              ],
            },
            {
              $or: [
                { review_entity_type: targetType, review_entity_id: id },
                { review_entity_type: targetType, review_entity_id: id.toLowerCase() },
                { targetType: targetType, targetId: id },
                { targetType: targetType, targetId: id.toLowerCase() },
                ...(targetType === 'shop' ? [{ shop_id: id }, { shop_id: id.toLowerCase() }] : []),
                ...(targetType === 'product' ? [{ product_id: id }, { product_id: id.toLowerCase() }] : []),
                ...(targetType === 'service' ? [{ service_id: id }, { service_id: id.toLowerCase() }] : []),
                ...(targetType === 'provider' ? [{ provider_id: id }, { shop_id: id }] : []),
              ],
            },
          ],
        },
      },
      {
        $group: {
          _id: null,
          averageRating: {
            $avg: {
              $toDouble: {
                $ifNull: ['$review_rating', '$rating'],
              },
            },
          },
          totalReviews: { $sum: 1 },
        },
      },
    ]).toArray();

    if (!aggregationResult || aggregationResult.length === 0) {
      return { averageRating: 0, totalReviews: 0 };
    }

    const { averageRating, totalReviews } = aggregationResult[0] as any;
    return {
      averageRating: totalReviews > 0 ? Number((averageRating || 0).toFixed(2)) : 0,
      totalReviews: totalReviews || 0,
    };
  } catch (error: any) {
    logger.error(error, `Failed to aggregate reviews for ${entityType} ${entityId}`);
    return { averageRating: 0, totalReviews: 0 };
  }
}

async function fetchBatchReviewsSummaryMap(db: any): Promise<Map<string, { averageRating: number; totalReviews: number }>> {
  const map = new Map<string, { averageRating: number; totalReviews: number }>();
  if (!db) return map;

  try {
    const results = await db.collection('reviews').aggregate([
      {
        $match: {
          $or: [
            { review_status: 'published' },
            { status: 'published' },
            { $and: [{ review_status: { $exists: false } }, { status: { $exists: false } }] },
          ],
        },
      },
      {
        $project: {
          targetType: {
            $toLower: {
              $ifNull: [
                '$review_entity_type',
                {
                  $ifNull: [
                    '$targetType',
                    {
                      $cond: [
                        { $and: [{ $ne: ['$product_id', null] }, { $ne: ['$product_id', ''] }] },
                        'product',
                        {
                          $cond: [
                            { $and: [{ $ne: ['$shop_id', null] }, { $ne: ['$shop_id', ''] }] },
                            'shop',
                            {
                              $cond: [
                                { $and: [{ $ne: ['$service_id', null] }, { $ne: ['$service_id', ''] }] },
                                'service',
                                'unknown',
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          },
          targetId: {
            $ifNull: [
              '$review_entity_id',
              {
                $ifNull: [
                  '$targetId',
                  {
                    $ifNull: ['$product_id', { $ifNull: ['$shop_id', '$service_id'] }],
                  },
                ],
              },
            ],
          },
          productId: '$product_id',
          shopId: '$shop_id',
          serviceId: '$service_id',
          numericRating: {
            $toDouble: { $ifNull: ['$review_rating', '$rating'] },
          },
        },
      },
      {
        $match: {
          targetType: { $ne: 'unknown' },
          targetId: { $ne: null },
        },
      },
      {
        $group: {
          _id: {
            targetType: '$targetType',
            targetId: '$targetId',
          },
          averageRating: { $avg: '$numericRating' },
          totalReviews: { $sum: 1 },
        },
      },
    ]).toArray();

    for (const item of results) {
      if (item._id?.targetType && item._id?.targetId) {
        const type = String(item._id.targetType).toLowerCase().trim();
        const id = String(item._id.targetId).trim();
        const summary = {
          averageRating: Number((item.averageRating || 0).toFixed(2)),
          totalReviews: item.totalReviews || 0,
        };
        map.set(`${type}:${id}`, summary);
        map.set(`${type}:${id.toLowerCase()}`, summary);
      }
    }
  } catch (error: any) {
    logger.error(error, '[Marketplace] Failed to fetch batch reviews summary');
  }

  return map;
}

// --- In-Memory Catalog Cache for High-Throughput Marketplace Browsing ---
interface CatalogCache {
  shops: ShopData[];
  products: ProductData[];
  services: ServiceData[];
  providers: ServiceProviderData[];
  timestamp: number;
}

let catalogCache: CatalogCache | null = null;
const CACHE_TTL_MS = env.catalogCacheTtlMs;
const CATALOG_CACHE_KEY = 'marketplace:catalog:v1';
const CATEGORIES_CACHE_KEY = 'marketplace:categories:v1';
const METRICS_CACHE_KEY = 'marketplace:platform-metrics:v1';

const SELLER_USERS_MISSING_TTL_MS = 5 * 60 * 1000;
let sellerUsersMissingUntil = 0;

function isCatalogFresh(cache: CatalogCache | null): cache is CatalogCache {
  return Boolean(cache && CACHE_TTL_MS > 0 && Date.now() - cache.timestamp < CACHE_TTL_MS);
}

async function waitForMongo(): Promise<typeof mongoose.connection.db | null> {
  const start = Date.now();

  // Already connected
  if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
    return mongoose.connection.db ?? null;
  }

  // Attempt reconnect
  logger.warn('[Marketplace] MongoDB not connected. Attempting reconnect before catalog fetch...');
  const connected = await connectMongoWithRetry(2, 500);

  if (connected && mongoose.connection.db) {
    logger.info(`[Marketplace] MongoDB reconnected in ${Date.now() - start}ms.`);
    return mongoose.connection.db;
  }

  return null;
}

async function fetchSellerUsersMap(sellerIds?: string[]): Promise<Map<string, any>> {
  const sellerMap = new Map<string, any>();

  if (Date.now() < sellerUsersMissingUntil) {
    return sellerMap;
  }

  const normalizedIds = Array.from(
    new Set((sellerIds ?? []).map((id) => id.trim()).filter(Boolean)),
  );
  if (sellerIds && normalizedIds.length === 0) {
    return sellerMap;
  }

  try {
    // Query only required seller IDs when provided; skip full-table scans on point lookups
    const res = normalizedIds.length > 0
      ? await pgPool.query(
          `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email,
                  seller_phone_number, phone, seller_profile_image, profile_photo_url,
                  seller_verification_status, email_verified, phone_verified,
                  seller_account_status, created_at
           FROM seller_users
           WHERE seller_id = ANY($1::text[]) OR user_id = ANY($1::text[])`,
          [normalizedIds],
        )
      : await pgPool.query(
          `SELECT user_id, seller_id, seller_full_name, full_name, seller_email, email,
                  seller_phone_number, phone, seller_profile_image, profile_photo_url,
                  seller_verification_status, email_verified, phone_verified,
                  seller_account_status, created_at
           FROM seller_users`,
        );

    for (const s of res.rows) {
      if (s.seller_id) sellerMap.set(String(s.seller_id).toLowerCase(), s);
      if (s.user_id) sellerMap.set(String(s.user_id).toLowerCase(), s);
    }
  } catch (err: any) {
    const code = err?.code;
    const msg = String(err?.message || err || '');
    if (code === '42P01' || msg.includes('seller_users')) {
      // Cache missing shared table state so Buyer DB doesn't repeat failing queries per request
      sellerUsersMissingUntil = Date.now() + SELLER_USERS_MISSING_TTL_MS;
    }
    logger.warn({ err: msg }, '[Marketplace] Query to PostgreSQL seller_users skipped/unavailable, falling back to embedded shopDoc details');
  }
  return sellerMap;
}

// --- Direct Marketplace Builders & Helpers ---
const FALLBACK_BANNER_IMAGE =
  'https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800&q=80';
const FALLBACK_THUMBNAIL_IMAGE =
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80';
const CLOUDINARY_HOST = 'res.cloudinary.com';

const TAG_COLORS = [
  'green', 'teal', 'blue', 'orange', 'red', 'yellow', 'gray', 'slate', 'pink',
  'purple', 'rose', 'indigo', 'sky', 'lime', 'amber', 'cyan', 'violet', 'fuchsia', 'stone'
];
const DEFAULT_SERVICE_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_SERVICE_SLOTS = ['09:00', '12:00', '15:00'];

function asString(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
  }
  return fallback;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function isBase64Payload(value: string): boolean {
  const compact = value.replace(/\s+/g, '');
  return compact.length > 100 && /^[A-Za-z0-9+/]+={0,2}$/.test(compact);
}

function asImageSource(value: unknown): string {
  if (typeof value === 'string') {
    const source = value.trim();
    if (!source) return '';
    if (source.startsWith('{')) {
      try {
        return asImageSource(JSON.parse(source));
      } catch {
        return source;
      }
    }
    return source;
  }
  const record = asRecord(value);
  const candidateKeys = ['secure_url', 'url', 'src', 'image', 'imageUrl', 'image_url'];
  for (const key of candidateKeys) {
    const candidate = record[key];
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return '';
}

function formatCloudinaryUrl(source: string): string {
  if (!source) return source;
  if (source.startsWith(`http://${CLOUDINARY_HOST}/`)) {
    return source.replace(/^http:\/\//i, 'https://');
  }
  if (source.startsWith(`//${CLOUDINARY_HOST}/`)) {
    return `https:${source}`;
  }
  if (source.startsWith(`${CLOUDINARY_HOST}/`)) {
    return `https://${source}`;
  }
  return source;
}

function asImageArray(value: unknown, fallbackMime = 'image/jpeg'): string[] {
  const rawItems = Array.isArray(value) ? value : [value];
  if (rawItems.length === 0) return [];
  const images: string[] = [];
  let dataPrefix = `data:${fallbackMime};base64,`;
  for (const item of rawItems) {
    const source = formatCloudinaryUrl(asImageSource(item));
    if (!source) continue;
    if (source.startsWith('data:image/')) {
      images.push(source);
      continue;
    }
    if (source.startsWith('http://') || source.startsWith('https://') || source.startsWith('/')) {
      images.push(source);
      continue;
    }
    if (isBase64Payload(source)) {
      images.push(`${dataPrefix}${source}`);
      continue;
    }
    images.push(source);
  }
  return Array.from(new Set(images));
}

function slugify(raw: string, fallbackPrefix: string): string {
  const value = asString(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return value.length > 0 ? value : `${fallbackPrefix}-${Date.now()}`;
}

function titleCase(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function hashCode(value: string): number {
  let hash = 0;
  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash;
}

function seededInt(seed: string, min: number, max: number): number {
  if (max <= min) return min;
  return min + (hashCode(seed) % (max - min + 1));
}

function seededFloat(seed: string, min: number, max: number, precision = 1): number {
  if (max <= min) return min;
  const ratio = hashCode(seed) / 0xffffffff;
  const value = min + ratio * (max - min);
  return Number(value.toFixed(precision));
}

function toIsoDate(value: unknown, fallback: Date): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return fallback.toISOString();
}

function pickFirstString(record: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value.length > 0) return value;
  }
  return fallback;
}

function resolveShopType(shopType: unknown): 'goods' | 'services' | 'hybrid_seller' {
  const value = asString(shopType).toLowerCase().trim();
  if (value === 'service' || value === 'services' || value === 'service_provider' || value === 'services_seller') return 'services';
  if (value === 'hybrid' || value === 'hybrid_seller' || value === 'hybrid_provider') return 'hybrid_seller';
  return 'goods';
}

function mapStatus(rawStatus: unknown, defaultStatus = 'draft'): string {
  const status = asString(rawStatus).toLowerCase();
  if (status === 'active' || status === 'published' || status === 'approved') {
    return 'published';
  }
  if (status === 'inactive' || status === 'draft') {
    return 'draft';
  }
  if (status === 'suspended') return 'suspended';
  if (status === 'archived') return 'archived';
  if (status === 'pending_review') return 'pending_review';
  return defaultStatus;
}

function buildTagSet(seller_space_categories: string[]): Array<{ name: string; color: string }> {
  return seller_space_categories.slice(0, 5).map((category, index) => ({
    name: titleCase(category),
    color: TAG_COLORS[index % TAG_COLORS.length] ?? 'gray',
  }));
}

function roundPrice(value: number): number {
  return Number(value.toFixed(2));
}

function buildMarketplaceProduct(
  productDoc: any,
  inventoryDoc: any,
  shopDoc: any,
  reviewsSummary: { averageRating: number; totalReviews: number },
  sellerUser?: any
): { dto: any; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const now = new Date();

  const id = asString(productDoc.product_id || productDoc._id);
  const shopId = asString(productDoc.shop_id);
  const sellerId = asString(productDoc.seller_id ?? shopDoc?.seller_id);

  if (!id) errors.push('Product ID is missing.');
  if (!shopId) errors.push('Shop ID is missing.');

  const attributes = asRecord(productDoc.attributes);
  const productName = asString(productDoc.product_name || productDoc.productName || productDoc.name).trim();
  if (!productName) errors.push('Product Name is required.');

  const category = asString(productDoc.product_category_id || productDoc.categoryId || productDoc.category, 'general');
  const subCategory = asString(productDoc.product_subcategory_id || productDoc.subcategoryId || productDoc.subcategory, '');

  const imageList = asImageArray(productDoc.product_images);
  const thumbnail = imageList[0] || shopDoc?.shop_logo_url || FALLBACK_THUMBNAIL_IMAGE;

  const invPricing = inventoryDoc?.pricing;
  const invStock = inventoryDoc?.inventory;

  const rawBasePrice =
    productDoc.product_price !== undefined && productDoc.product_price !== null && Number(productDoc.product_price) > 0
      ? productDoc.product_price
      : invPricing?.listPrice || invPricing?.salePrice || productDoc.price || 99;

  const basePrice = asNumber(rawBasePrice, 99);

  let rawDiscountPrice =
    productDoc.product_discount_price !== undefined && productDoc.product_discount_price !== null && Number(productDoc.product_discount_price) > 0
      ? productDoc.product_discount_price
      : invPricing?.salePrice && invPricing.listPrice && invPricing.salePrice < invPricing.listPrice
      ? invPricing.salePrice
      : 0;

  let discountPrice = asNumber(rawDiscountPrice, 0);
  const discountPercent = basePrice > 0 && discountPrice > 0 && discountPrice < basePrice
    ? Math.max(0, Math.min(80, Math.round(((basePrice - discountPrice) / basePrice) * 100)))
    : 0;

  const rawQuantity =
    productDoc.product_stock_quantity !== undefined && productDoc.product_stock_quantity !== null && Number(productDoc.product_stock_quantity) > 0
      ? productDoc.product_stock_quantity
      : invStock?.inventory_available_quantity !== undefined
      ? invStock.inventory_available_quantity
      : 100;

  const quantity = asNumber(rawQuantity, 100);
  const currency = asString(productDoc.product_currency || invPricing?.currency || attributes.currency, 'INR').toUpperCase();
  const createdAt = toIsoDate(productDoc.product_created_at || productDoc.createdAt, now);
  const updatedAt = toIsoDate(productDoc.product_updated_at || productDoc.updatedAt, now);

  const rawVariantList = Array.isArray(attributes.variants) ? attributes.variants : [];
  const variants: Array<{ name: string; options: string[] }> = [];
  for (const variant of rawVariantList) {
    const record = asRecord(variant);
    const variantName = asString(record.name);
    const options = asStringArray(record.options);
    if (variantName && options.length > 0) {
      variants.push({ name: variantName, options });
    }
  }

  const specifications: Record<string, string> = {};
  const specificationFields: Array<[string, string]> = [
    ['Manufacturer', asString(attributes.manufacturerBrand)],
    ['Model', asString(attributes.modelOrVariant)],
    ['Packaging', asString(attributes.packagingType)],
    ['Compliance', asString(attributes.complianceType)],
    ['QC Standard', asString(attributes.qcStandard)],
    ['Barcode', asString(attributes.barcodeGtin)],
  ];
  for (const [label, value] of specificationFields) {
    if (value) specifications[label] = value;
  }

  const sellerUserId = asString(sellerUser?.user_id ?? shopDoc?.seller_id);

  const rating = reviewsSummary.totalReviews > 0
    ? reviewsSummary.averageRating
    : 0;
  const reviewsCount = reviewsSummary.totalReviews > 0
    ? reviewsSummary.totalReviews
    : 0;

  const resolvedSlug = asString(productDoc.product_slug || productDoc.slug) || slugify(`${productName || 'product'}-${id.slice(-6)}`, 'product');
  const resolvedBrand = asString(productDoc.product_brand_id || productDoc.brand || shopDoc?.shop_name || 'Marketplace Seller');
  const rawProductStatus = productDoc.product_status || productDoc.status || 'active';
  const resolvedStatus = mapStatus(rawProductStatus, 'published');
  const resolvedVisibility = asString(productDoc.product_visibility || productDoc.visibility, 'public');
  const resolvedDescription = asString(productDoc.product_description || productDoc.description, `${productName} listing`);

  const images = imageList.length > 0 ? imageList : [thumbnail];

  const dto: any = {
    // Canonical fields
    product_id: id,
    shop_id: shopId,
    seller_id: sellerId,
    product_name: productName || `Product ${id.slice(-6)}`,
    product_slug: resolvedSlug,
    product_description: resolvedDescription,
    product_price: roundPrice(basePrice),
    product_discount_price: roundPrice(discountPrice),
    product_category_id: category,
    product_subcategory_id: subCategory,
    product_brand_id: resolvedBrand,
    product_status: resolvedStatus,
    product_visibility: resolvedVisibility,
    product_stock_quantity: quantity,
    product_images: images,

    // UI & Client projection fields
    id,
    sellerUserId,
    name: productName || `Product ${id.slice(-6)}`,
    slug: resolvedSlug,
    brand: resolvedBrand,
    category,
    subCategory,
    description: resolvedDescription,
    media: {
      thumbnail,
      images,
    },
    pricing: {
      currency,
      price: roundPrice(basePrice),
      discountPrice: roundPrice(discountPrice),
      discountPercent: roundPrice(discountPercent),
    },
    stock: {
      inStock: quantity > 0,
      quantity,
      sku: asString(attributes.sku, `SKU-${id.slice(-8).toUpperCase()}`),
    },
    variants: variants.length > 0 ? variants : undefined,
    specifications: Object.keys(specifications).length > 0 ? specifications : undefined,
    rating,
    reviewsCount,
    reviews_count: reviewsCount,
    soldCount: asNumber(productDoc.soldCount || productDoc.sold_count, 0),
    shipping: {
      freeShipping: asBoolean(attributes.freeShipping, true),
      estimatedDays: asString(attributes.estimatedDays, '2-4 business days'),
    },
    warranty: asString(attributes.warranty, 'Standard seller warranty'),
    tags: Array.from(new Set([category, subCategory, ...asStringArray(attributes.tags)]))
      .filter((tag) => tag.length > 0)
      .slice(0, 8),
    status: resolvedStatus,
    createdAt,
    updatedAt,
  };

  return { dto, isValid: errors.length === 0, errors };
}

function buildMarketplaceService(
  serviceDoc: any,
  policyDoc: any,
  providerDoc: any,
  reviewsSummary: { averageRating: number; totalReviews: number },
  sellerUser?: any
): { dto: any; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const now = new Date();

  const id = asString(serviceDoc.service_id || serviceDoc._id);
  const providerId = asString(serviceDoc.provider_id || serviceDoc.shop_id);
  const sellerId = asString(serviceDoc.seller_id ?? providerDoc?.seller_id);

  if (!id) errors.push('Service ID is missing.');
  if (!providerId) errors.push('Provider ID is missing.');

  const attributes = asRecord(serviceDoc.attributes);
  const serviceName = asString(serviceDoc.service_name || serviceDoc.serviceName || serviceDoc.name).trim();
  if (!serviceName) errors.push('Service Name is required.');

  const category = asString(serviceDoc.service_category_id || serviceDoc.categoryId || serviceDoc.category, 'professional_service');
  const subCategory = asString(serviceDoc.service_subcategory_id || serviceDoc.subcategoryId || serviceDoc.subcategory, category);
  const imageList = asImageArray(serviceDoc.service_images);
  const thumbnail = imageList[0] || providerDoc?.provider_logo_url || providerDoc?.shop_logo_url || FALLBACK_THUMBNAIL_IMAGE;

  const policyPricing = policyDoc?.pricing;
  const policyPackages = Array.isArray(policyDoc?.packages) ? policyDoc.packages : [];
  const primaryPackagePrice = policyPackages.find((pkg: any) => pkg.isActive !== false)?.price;

  const rawServicePrice =
    serviceDoc.service_price !== undefined && serviceDoc.service_price !== null && Number(serviceDoc.service_price) > 0
      ? serviceDoc.service_price
      : policyPricing?.listPrice || policyPricing?.salePrice || primaryPackagePrice || serviceDoc.price || 99;

  const basePrice = asNumber(rawServicePrice, 99);
  let rawServiceDiscountPrice =
    serviceDoc.service_discount_price !== undefined && serviceDoc.service_discount_price !== null && Number(serviceDoc.service_discount_price) > 0
      ? serviceDoc.service_discount_price
      : policyPricing?.salePrice && policyPricing.listPrice && policyPricing.salePrice < policyPricing.listPrice
      ? policyPricing.salePrice
      : 0;
  let salePrice = asNumber(rawServiceDiscountPrice, 0);
  const discountPercent = basePrice > 0 && salePrice > 0 && salePrice < basePrice
    ? Math.max(0, Math.min(80, Math.round(((basePrice - salePrice) / basePrice) * 100)))
    : 0;

  const currency = asString(serviceDoc.service_currency || policyPricing?.currency || attributes.currency, 'INR').toUpperCase();

  const availability = asRecord(attributes.availability);
  const days = asStringArray(availability.days);
  const timeSlots = asStringArray(availability.timeSlots);
  const estimatedMinutes = Math.max(30, Math.round(asNumber(serviceDoc.service_duration_minutes || attributes.durationMinutes || attributes.estimatedMinutes, 60)));
  const maxMinutes = Math.max(estimatedMinutes, Math.round(asNumber(attributes.maxDurationMinutes, estimatedMinutes + 60)));

  const location = serviceDoc.location;
  const locationList = typeof location === 'string' ? [location] : asStringArray(location);
  const serviceAreas = locationList.length > 0 ? locationList : asStringArray(attributes.serviceAreas);
  const sellerUserId = asString(sellerUser?.user_id ?? providerDoc?.seller_id);
  const createdAt = toIsoDate(serviceDoc.service_created_at || serviceDoc.createdAt, now);
  const updatedAt = toIsoDate(serviceDoc.service_updated_at || serviceDoc.updatedAt, now);

  const pricingType = asString(attributes.pricingType, asString(attributes.priceType, 'fixed')).toLowerCase();
  const service_pricing_type = pricingType.includes('hour') ? 'hourly' : 'fixed';
  const hourlyRate = service_pricing_type === 'hourly'
    ? Math.max(1, asNumber(attributes.hourlyRate, basePrice || 1))
    : Math.max(1, asNumber(attributes.hourlyRate, Math.max(1, Math.round(basePrice / 2))));
  const inspectionFee = Math.max(0, asNumber(attributes.inspectionFee, 0));

  const rating = reviewsSummary.totalReviews > 0
    ? reviewsSummary.averageRating
    : 0;
  const reviewsCount = reviewsSummary.totalReviews > 0
    ? reviewsSummary.totalReviews
    : 0;

  const pricing: any = {
    type: service_pricing_type,
    currency,
    basePrice: roundPrice(salePrice > 0 ? salePrice : basePrice),
    listPrice: roundPrice(basePrice),
    salePrice: roundPrice(salePrice),
    hourlyRate: roundPrice(hourlyRate),
    inspectionFee: roundPrice(inspectionFee),
  };

  if (discountPercent > 0) {
    pricing.discountPercent = roundPrice(discountPercent);
  }

  const resolvedSlug = asString(serviceDoc.service_slug || serviceDoc.slug) || slugify(`${serviceName || 'service'}-${id.slice(-6)}`, 'service');
  const rawServiceStatus = serviceDoc.service_status || serviceDoc.status || 'active';
  const resolvedStatus = mapStatus(rawServiceStatus, 'published');
  const resolvedVisibility = asString(serviceDoc.service_visibility || serviceDoc.visibility, 'public');
  const resolvedDescription = asString(serviceDoc.service_description || serviceDoc.description, `${serviceName} service listing`);
  const images = imageList.length > 0 ? imageList : [thumbnail];

  const dto: any = {
    // Canonical fields
    service_id: id,
    provider_id: providerId,
    seller_id: sellerId,
    service_name: serviceName || `Service ${id.slice(-6)}`,
    service_description: resolvedDescription,
    service_price: roundPrice(basePrice),
    service_category_id: category,
    service_subcategory_id: subCategory,
    service_status: resolvedStatus,
    service_visibility: resolvedVisibility,
    service_images: images,

    // UI & Client projection fields
    id,
    sellerUserId,
    name: serviceName || `Service ${id.slice(-6)}`,
    slug: resolvedSlug,
    category,
    subCategory,
    description: resolvedDescription,
    media: {
      thumbnail,
      images,
    },
    pricing,
    duration: {
      estimatedMinutes,
      maxMinutes,
    },
    availability: {
      days: days.length > 0 ? days : DEFAULT_SERVICE_DAYS,
      timeSlots: timeSlots.length > 0 ? timeSlots : DEFAULT_SERVICE_SLOTS,
      emergencyAvailable: asBoolean(availability.emergencyAvailable, false),
    },
    serviceAreas: serviceAreas.length > 0 ? serviceAreas : ['remote'],
    features: asStringArray(attributes.features),
    requirements: asStringArray(attributes.requirements),
    process: asStringArray(attributes.process),
    rating,
    reviewsCount,
    reviews_count: reviewsCount,
    bookingCount: asNumber(serviceDoc.bookingCount || serviceDoc.booking_count, 0),
    tags: Array.from(new Set([category, subCategory, ...asStringArray(attributes.tags)]))
      .filter((tag) => tag.length > 0)
      .slice(0, 8),
    status: resolvedStatus,
    createdAt,
    updatedAt,
  };

  return { dto, isValid: errors.length === 0, errors };
}

function buildMarketplaceShop(
  shopDoc: any,
  sellerUser: any,
  productsCount: number,
  reviewsSummary: { averageRating: number; totalReviews: number },
  ordersCompleted = 0
): { dto: any; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const now = new Date();

  const shopId = asString(shopDoc.shop_id || shopDoc._id);
  const sellerId = asString(shopDoc.seller_id ?? shopId);

  if (!shopId) errors.push('Shop ID is missing.');

  const shopName = asString(shopDoc.shop_name || shopDoc.name).trim() || `Shop ${shopId.slice(-6)}`;
  const rawShopType = shopDoc.shop_type || shopDoc.type;
  const shop_type = resolveShopType(rawShopType);

  const seller_space_categories = asStringArray(shopDoc.seller_space_categories).map((c) => asString(c).trim().toLowerCase()).filter(Boolean);
  const seller_space_subcategories = asStringArray(shopDoc.seller_space_subcategories).map((c) => asString(c).trim().toLowerCase()).filter(Boolean);
  const storeAddress = asRecord(shopDoc.store_address || shopDoc.address);
  const operatingHours = asRecord(shopDoc.operating_hours || shopDoc.operatingHours);
  const sellerUserId = asString(sellerUser?.user_id ?? shopDoc?.seller_id);

  const logoImage = asString(shopDoc.shop_logo_url || shopDoc.logo_url || shopDoc.logo, FALLBACK_THUMBNAIL_IMAGE);
  const bannerImage = asString(shopDoc.shop_banner_url || shopDoc.banner_url || shopDoc.banner, FALLBACK_BANNER_IMAGE);
  const gallery = asImageArray(shopDoc.shop_images || shopDoc.images || shopDoc.gallery);
  const ownerPersonalPhoto = asString(
    sellerUser?.seller_profile_image ||
    shopDoc.seller_profile_image ||
    shopDoc.owner_photo ||
    ''
  );
  const ownerFullName = asString(
    sellerUser?.seller_full_name ||
    shopDoc.seller_full_name ||
    shopDoc.owner_name ||
    'Store Owner'
  );

  const rawEstablishedYear = shopDoc.established_year || shopDoc.establishedYear || shopDoc.business?.established;
  const establishedYearValue = rawEstablishedYear ? Math.trunc(asNumber(rawEstablishedYear, 0)) : 0;
  const establishedYear =
    establishedYearValue >= 1900 && establishedYearValue <= now.getUTCFullYear()
      ? establishedYearValue
      : 0;
  const yearsInBusiness = establishedYear > 0 ? Math.max(1, now.getUTCFullYear() - establishedYear + 1) : 0;
  const createdAt = toIsoDate(shopDoc.shop_created_at || shopDoc.createdAt, now);
  const updatedAt = toIsoDate(shopDoc.shop_updated_at || shopDoc.updatedAt, now);

  const isVerified = Boolean(
    sellerUser?.seller_email_verified &&
    sellerUser?.seller_phone_verified
  ) || asBoolean(shopDoc.isVerified, false);
  const shopTagline = seller_space_categories.length > 0
    ? `${titleCase(seller_space_categories[0] ?? 'Marketplace')} specialist`
    : 'Trusted marketplace seller';

  const address_line_1 = pickFirstString(storeAddress, ['address_line_1', 'line1', 'street']);
  const city = pickFirstString(storeAddress, ['city', 'city_name'], 'City');
  const country = pickFirstString(storeAddress, ['country', 'country_code'], 'Country');

  const rating = reviewsSummary.totalReviews > 0
    ? reviewsSummary.averageRating
    : 0;
  const reviewsCount = reviewsSummary.totalReviews > 0
    ? reviewsSummary.totalReviews
    : 0;

  const resolvedSlug = asString(shopDoc.shop_slug || shopDoc.slug) || slugify(`${shopName}-${shopId.slice(-6)}`, 'shop');
  const resolvedStatus = mapStatus(shopDoc.shop_status || shopDoc.status, 'active');
  const resolvedVisibility = asString(shopDoc.shop_visibility || shopDoc.visibility, 'public');
  const resolvedDescription = asString(shopDoc.shop_description || shopDoc.description, `${shopName} marketplace storefront.`);

  const dto: any = {
    // Canonical fields
    shop_id: shopId,
    seller_id: sellerId,
    shop_name: shopName,
    shop_slug: resolvedSlug,
    shop_logo_url: logoImage,
    shop_banner_url: bannerImage,
    seller_full_name: ownerFullName,
    seller_profile_image: ownerPersonalPhoto,
    shop_description: resolvedDescription,
    shop_address: asString(shopDoc.shop_address || shopDoc.address || address_line_1 || city),
    shop_city: asString(shopDoc.shop_city || city || storeAddress.city),
    shop_state: asString(shopDoc.shop_state || storeAddress.state || storeAddress.province, ''),
    shop_country: asString(shopDoc.shop_country || country || storeAddress.country, 'India'),
    shop_pin_code: asString(shopDoc.shop_pin_code || storeAddress.address_pin_code, ''),
    shop_status: resolvedStatus,
    shop_visibility: resolvedVisibility,
    shop_type,
    seller_type: shop_type === 'hybrid_seller' ? 'hybrid_seller' : 'goods_seller',
    distance: `${seededFloat(`${shopId}:distance`, 0.8, 4.8, 1)} km away`,

    // UI & Client projection fields
    id: shopId,
    slug: resolvedSlug,
    name: shopName,
    status: resolvedStatus,
    description: resolvedDescription,
    tagline: shopTagline,
    isVerified,
    verificationLevel: isVerified ? 'Verified' : 'Basic',
    viewMode: 'shop',
    media: {
      bannerImage,
      logoImage,
      gallery: gallery.length > 0 ? gallery : [bannerImage],
    },
    rating,
    reviewsCount,
    reviews_count: reviewsCount,
    products_count: productsCount,
    followersCount: 0,
    wishlistCount: 0,
    seller_space_categories,
    seller_space_subcategories,
    tags: buildTagSet(seller_space_categories),
    seller: {
      avatar: ownerPersonalPhoto,
      profilePhotoUrl: ownerPersonalPhoto,
      name: ownerFullName,
      fullName: ownerFullName,
      role: shop_type === 'hybrid_seller' ? 'hybrid_seller' : 'goods_seller',
      experienceYears: yearsInBusiness,
      userId: sellerUserId,
    },
    ownerName: ownerFullName,
    ownerPhotoUrl: ownerPersonalPhoto,
    stats: {
      productsCount,
      yearsInBusiness,
      totalSales: '0',
      ordersCompleted,
      responseRate: 98,
      avgResponseTimeHours: 3,
      repeatCustomerRate: 0,
    },
    business: {
      registration: sellerId,
      taxId: `TAX-${shopId.slice(-6)}`,
      type: shop_type,
      established: establishedYear,
      certifications: ['Verified Seller'],
    },
    contact: {
      address: address_line_1 || city,
      city,
      country,
      email: asString(shopDoc.business_email || shopDoc.businessEmail || sellerUser?.seller_email || sellerUser?.email, 'support@openedtrade.com'),
      phone: asString(shopDoc.business_phone || shopDoc.businessPhone || shopDoc.customer_support_number || shopDoc.customerSupportNumber || sellerUser?.seller_phone_number || sellerUser?.phone, 'N/A'),
      hours: pickFirstString(operatingHours, ['summary', 'hours'], 'Mon-Sat 09:00-18:00') || 'Mon-Sat 09:00-18:00',
      supportChannels: ['chat', 'phone', 'email'],
    },
    delivery: {
      deliveryType: ['standard', 'express'],
      estimatedDeliveryDays: `${seededInt(`${shopId}:delivery-min`, 2, 4)}-${seededInt(`${shopId}:delivery-max`, 5, 9)} business days`,
      internationalShipping: seededInt(`${shopId}:intl`, 0, 1) === 1,
      cashOnDelivery: seededInt(`${shopId}:cod`, 0, 1) === 1,
    },
    policies: {
      returnPolicy: 'Returns accepted within 30 days for eligible items.',
      shippingPolicy: 'Shipping timelines depend on destination and product type.',
      cancellationPolicy: 'Orders can be canceled before dispatch.',
      warrantyPolicy: 'Warranty terms vary by product listing.',
    },
    badges: isVerified ? ['verified'] : ['active'],
    createdAt,
    updatedAt,
    sellerUserId,
  };

  return { dto, isValid: errors.length === 0, errors };
}

function buildMarketplaceProvider(
  shopDoc: any,
  sellerUser: any,
  servicesCount: number,
  reviewsSummary: { averageRating: number; totalReviews: number },
  jobsCompleted = 0
): { dto: any; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const now = new Date();

  const shopId = asString(shopDoc.provider_id || shopDoc.shop_id || shopDoc._id);
  const sellerId = asString(shopDoc.seller_id ?? shopId);

  if (!shopId) errors.push('Provider ID is missing.');

  const providerName = asString(shopDoc.provider_name || shopDoc.shop_name || shopDoc.name).trim() || `Provider ${shopId.slice(-6)}`;
  const rawShopType = shopDoc.shop_type || shopDoc.type;
  const shop_type = resolveShopType(rawShopType);

  const seller_space_categories = asStringArray(shopDoc.seller_space_categories).map((c) => asString(c).trim().toLowerCase()).filter(Boolean);
  const seller_space_subcategories = asStringArray(shopDoc.seller_space_subcategories).map((c) => asString(c).trim().toLowerCase()).filter(Boolean);
  const providerCategories = seller_space_categories.length > 0 ? seller_space_categories : ['professional_service'];
  const storeAddress = asRecord(shopDoc.store_address || shopDoc.address);
  const operatingHours = asRecord(shopDoc.operating_hours || shopDoc.operatingHours);
  const sellerUserId = asString(sellerUser?.user_id ?? shopDoc?.seller_id);

  const logoImage = asString(shopDoc.provider_logo_url || shopDoc.shop_logo_url || shopDoc.logo_url || shopDoc.logo, FALLBACK_THUMBNAIL_IMAGE);
  const bannerImage = asString(shopDoc.provider_banner_url || shopDoc.shop_banner_url || shopDoc.banner_url || shopDoc.banner, FALLBACK_BANNER_IMAGE);
  const gallery = asImageArray(shopDoc.provider_images || shopDoc.shop_images || shopDoc.images || shopDoc.gallery);
  const ownerPersonalPhoto = asString(
    sellerUser?.seller_profile_image ||
    shopDoc.seller_profile_image ||
    shopDoc.owner_photo ||
    ''
  );
  const ownerFullName = asString(
    sellerUser?.seller_full_name ||
    shopDoc.seller_full_name ||
    shopDoc.owner_name ||
    'Service Provider'
  );

  const rawEstablishedYear = shopDoc.established_year || shopDoc.establishedYear || shopDoc.business?.established;
  const establishedYearValue = rawEstablishedYear ? Math.trunc(asNumber(rawEstablishedYear, 0)) : 0;
  const establishedYear =
    establishedYearValue >= 1900 && establishedYearValue <= now.getUTCFullYear()
      ? establishedYearValue
      : 0;
  const yearsInBusiness = establishedYear > 0 ? Math.max(1, now.getUTCFullYear() - establishedYear + 1) : 0;
  const createdAt = toIsoDate(shopDoc.provider_created_at || shopDoc.shop_created_at || shopDoc.createdAt, now);
  const updatedAt = toIsoDate(shopDoc.provider_updated_at || shopDoc.shop_updated_at || shopDoc.updatedAt, now);

  const isVerified = Boolean(
    sellerUser?.seller_email_verified &&
    sellerUser?.seller_phone_verified
  ) || asBoolean(shopDoc.isVerified, false);
  const shopTagline = seller_space_categories.length > 0
    ? `${titleCase(seller_space_categories[0] ?? 'Marketplace')} specialist`
    : 'Trusted marketplace provider';

  const address_line_1 = pickFirstString(storeAddress, ['address_line_1', 'line1', 'street']);
  const city = pickFirstString(storeAddress, ['city', 'city_name'], 'City');
  const country = pickFirstString(storeAddress, ['country', 'country_code'], 'Country');

  const rating = reviewsSummary.totalReviews > 0
    ? reviewsSummary.averageRating
    : 0;
  const reviewsCount = reviewsSummary.totalReviews > 0
    ? reviewsSummary.totalReviews
    : 0;

  const resolvedSlug = asString(shopDoc.provider_slug || shopDoc.slug) || slugify(`${providerName}-${shopId.slice(-6)}`, 'provider');
  const resolvedStatus = mapStatus(shopDoc.provider_status || shopDoc.status, 'active');
  const resolvedDescription = asString(shopDoc.provider_description || shopDoc.description, `${providerName} service provider profile.`);
  const resolvedEmail = asString(shopDoc.provider_email || shopDoc.shop_email || shopDoc.business_email || sellerUser?.seller_email, '');
  const resolvedPhone = asString(shopDoc.provider_phone_number || shopDoc.shop_phone_number || shopDoc.business_phone || sellerUser?.seller_phone_number, '');

  const dto: any = {
    // Canonical fields
    provider_id: shopId,
    seller_id: sellerId,
    provider_name: providerName,
    provider_email: resolvedEmail,
    provider_phone_number: resolvedPhone,
    provider_logo_url: logoImage,
    provider_banner_url: bannerImage,
    provider_description: resolvedDescription,
    provider_experience: yearsInBusiness,
    provider_rating: rating,
    provider_status: resolvedStatus,
    shop_type,
    seller_type: shop_type === 'hybrid_seller' ? 'hybrid_seller' : 'service_seller',
    distance: `${seededFloat(`${shopId}:distance`, 0.8, 4.8, 1)} km away`,
    responseTime: '< 1 hr',
    response_time: '< 1 hr',

    // UI & Client projection fields
    id: shopId,
    name: providerName,
    slug: resolvedSlug,
    status: resolvedStatus,
    tagline: shopTagline,
    description: resolvedDescription,
    isVerified,
    verificationLevel: isVerified ? 'Verified' : 'Basic',
    media: {
      bannerImage,
      logoImage,
      gallery: gallery.length > 0 ? gallery : [bannerImage],
    },
    rating,
    reviewsCount,
    reviews_count: reviewsCount,
    services_count: servicesCount,
    followersCount: 0,
    bookingCount: 0,
    seller_space_categories: providerCategories,
    seller_space_subcategories,
    tags: buildTagSet(providerCategories),
    provider: {
      avatar: ownerPersonalPhoto,
      profilePhotoUrl: ownerPersonalPhoto,
      name: ownerFullName,
      fullName: ownerFullName,
      role: shop_type === 'hybrid_seller' ? 'hybrid_provider' : 'service_provider',
      experienceYears: yearsInBusiness,
      userId: sellerUserId,
    },
    ownerName: ownerFullName,
    ownerPhotoUrl: ownerPersonalPhoto,
    stats: {
      servicesCount,
      yearsOfExperience: yearsInBusiness,
      jobsCompleted,
      responseRate: 98,
      avgResponseTimeHours: 2,
    },
    pricing: {
      pricingType: 'hourly',
      currency: 'USD',
    },
    serviceAreas: [city, country, 'remote'].filter((value) => value.length > 0),
    business: {
      registration: sellerId,
      taxId: `TAX-${shopId.slice(-6)}`,
      type: shop_type,
      established: establishedYear,
      certifications: ['Verified Provider'],
    },
    contact: {
      address: address_line_1 || city,
      city,
      country,
      email: resolvedEmail || 'support@openedtrade.com',
      phone: resolvedPhone || 'N/A',
      supportChannels: ['chat', 'phone', 'email'],
    },
    availability: {
      workingDays: Object.keys(operatingHours).length > 0 ? Object.keys(operatingHours) : DEFAULT_SERVICE_DAYS,
      workingHours: pickFirstString(operatingHours, ['summary', 'hours'], 'Mon-Sat 09:00-18:00') || 'Mon-Sat 09:00-18:00',
      emergencyAvailable: seededInt(`${shopId}:emergency`, 0, 1) === 1,
    },
    policies: {
      cancellationPolicy: 'Free cancellation up to 24h before service window.',
      reschedulePolicy: 'One free reschedule request per booking.',
      serviceGuarantee: 'Quality assurance with service revisit if needed.',
    },
    social: {
      website: `https://openedtrade.com/provider/${shopId.toLowerCase()}`,
    },
    badges: isVerified ? ['verified'] : ['active'],
    createdAt,
    updatedAt,
    sellerUserId,
  };

  return { dto, isValid: errors.length === 0, errors };
}

async function buildAuthoritativeCatalog(): Promise<CatalogCache> {
  const now = Date.now();
  const db = await waitForMongo();
  if (!db) {
    if (catalogCache) {
      logger.warn('[Marketplace] MongoDB unavailable. Serving stale catalog cache.');
      return catalogCache;
    }
    logger.error('[Marketplace] MongoDB unavailable and no stale cache available.');
    throw new AppError(503, 'Marketplace catalog database is temporarily unavailable. Please retry shortly.');
  }

  try {
    const activeShopFilter = {
      $or: [
        { status: { $in: ['active', 'published', 'approved'] } },
        { shop_status: { $in: ['active', 'published', 'approved'] } },
        { provider_status: { $in: ['active', 'published', 'approved'] } },
        { $and: [{ status: { $exists: false } }, { shop_status: { $exists: false } }] },
      ],
    };

    const activeItemFilter = {
      $or: [
        { status: { $in: ['active', 'published', 'approved'] } },
        { product_status: { $in: ['active', 'published', 'approved'] } },
        { service_status: { $in: ['active', 'published', 'approved'] } },
        { $and: [{ status: { $exists: false } }, { product_status: { $exists: false } }, { service_status: { $exists: false } }] },
      ],
    };

    const [shops, products, inventories, services, policies, reviewsMap] = await Promise.all([
      db.collection('shops').find(activeShopFilter).toArray(),
      db.collection('products').find(activeItemFilter).toArray(),
      db.collection('price_inventory_management').find({}).toArray(),
      db.collection('services').find(activeItemFilter).toArray(),
      db.collection('price_policies_management').find({}).toArray(),
      fetchBatchReviewsSummaryMap(db),
    ]);

    const {
      shopById,
      inventoryByProductId,
      policyByServiceId,
      productsCountByShopId,
      servicesCountByProviderId,
    } = buildCatalogLookupMaps({ shops, products, inventories, services, policies });

    const sellerIdCandidates = new Set<string>();
    for (const s of shops) {
      if (typeof s.seller_id === 'string' && s.seller_id.trim()) sellerIdCandidates.add(s.seller_id.trim());
    }
    for (const p of products) {
      if (typeof p.seller_id === 'string' && p.seller_id.trim()) sellerIdCandidates.add(p.seller_id.trim());
    }
    for (const sv of services) {
      if (typeof sv.seller_id === 'string' && sv.seller_id.trim()) sellerIdCandidates.add(sv.seller_id.trim());
    }

    const sellerMap = await fetchSellerUsersMap(Array.from(sellerIdCandidates));

    const getSummary = (type: string, id: string) => {
      return reviewsMap.get(`${type}:${id}`) || { averageRating: 0, totalReviews: 0 };
    };

    logger.info(`[Marketplace] Raw catalog fetched — shops: ${shops.length}, products: ${products.length}, services: ${services.length}, seller users mapped: ${sellerMap.size}, review summaries mapped: ${reviewsMap.size}`);

    const shopCompletedOrdersMap = new Map<string, number>();
    const providerCompletedJobsMap = new Map<string, number>();
    try {
      const [completedOrders, completedBookings] = await Promise.all([
        prisma.order.groupBy({
          by: ['shop_id'],
          where: {
            OR: [{ order_status: 'delivered' }, { order_status: 'completed' }, { order_shipping_status: 'delivered' }],
            shop_id: { not: null },
          },
          _count: { order_id: true },
        }).catch(() => []),
        prisma.booking.groupBy({
          by: ['provider_id'],
          where: {
            OR: [{ status: 'completed' }, { completion_status: 'completed' }],
          },
          _count: { booking_id: true },
        }).catch(() => []),
      ]);

      for (const row of completedOrders) {
        if (row.shop_id) {
          shopCompletedOrdersMap.set(row.shop_id, row._count.order_id);
          shopCompletedOrdersMap.set(row.shop_id.toLowerCase(), row._count.order_id);
        }
      }

      for (const row of completedBookings) {
        if (row.provider_id) {
          providerCompletedJobsMap.set(row.provider_id, row._count.booking_id);
          providerCompletedJobsMap.set(row.provider_id.toLowerCase(), row._count.booking_id);
        }
      }
    } catch (err: any) {
      logger.warn({ err: err?.message || err }, '[Marketplace] Completed orders/bookings aggregation failed');
    }

    const mappedShops: ShopData[] = [];
    const mappedProviders: ServiceProviderData[] = [];

    for (const shop of shops) {
      const shopId = asString(shop.shop_id || shop.provider_id || shop._id);
      if (!shopId) {
        logger.warn(
          `[Marketplace] ${JSON.stringify({
            code: 'MARKETPLACE_SHOP_INVALID',
            entity_id: String(shop?._id || 'unknown'),
            field: 'shop_id',
            reason: 'Missing shop_id, provider_id, and _id on MongoDB document',
            source: 'server2/marketplace.service',
            timestamp: new Date().toISOString(),
          })}`
        );
        continue;
      }

      const productsCount = productsCountByShopId.get(shopId) ?? 0;
      const providerLookupId = asString(shop.provider_id || shopId);
      const servicesCount =
        servicesCountByProviderId.get(shopId) ??
        servicesCountByProviderId.get(providerLookupId) ??
        0;

      const rawType = shop.shop_type || shop.type || '';
      const normType = String(rawType).toLowerCase().trim();
      const isHybrid = normType === 'hybrid' || normType === 'hybrid_seller' || normType === 'hybrid_provider';
      const isServiceOnly = normType === 'service' || normType === 'services' || normType === 'service_provider' || normType === 'services_seller';
      const isGoodsOnly = normType === 'goods' || normType === 'goods_seller' || normType === 'individual_retail' || normType === 'retail';

      const isGoods = isGoodsOnly || isHybrid || (!isServiceOnly && !isGoodsOnly && !isHybrid);
      const isServices = isServiceOnly || isHybrid || servicesCount > 0;

      const sellerKey = String(shop.seller_id ?? '').toLowerCase();
      const sellerUser = sellerKey ? sellerMap.get(sellerKey) || null : null;

      if (isGoods) {
        const revSummary = getSummary('shop', shopId);
        const ordersCompleted = shopCompletedOrdersMap.get(shopId) || shopCompletedOrdersMap.get(shopId.toLowerCase()) || 0;
        const { dto, isValid, errors } = buildMarketplaceShop(shop, sellerUser, productsCount, revSummary, ordersCompleted);
        if (isValid && (dto.status === 'published' || dto.status === 'approved' || dto.status === 'active')) {
          mappedShops.push(dto as any);
        } else if (!isValid) {
          logger.warn(
            `[Marketplace] ${JSON.stringify({
              code: 'MARKETPLACE_SHOP_INVALID',
              shop_id: shopId,
              name: shop.shop_name || 'Unnamed Shop',
              errors,
              source: 'server2/marketplace.service',
              timestamp: new Date().toISOString(),
            })}`
          );
        }
      }

      if (isServices) {
        const providerId = asString(shop.provider_id || shopId);
        const revSummary = getSummary('provider', providerId);
        const jobsCompleted = providerCompletedJobsMap.get(providerId) || providerCompletedJobsMap.get(providerId.toLowerCase()) || providerCompletedJobsMap.get(shopId) || providerCompletedJobsMap.get(shopId.toLowerCase()) || 0;
        const { dto, isValid, errors } = buildMarketplaceProvider(shop, sellerUser, servicesCount, revSummary, jobsCompleted);
        if (isValid && (dto.status === 'published' || dto.status === 'approved' || dto.status === 'active')) {
          mappedProviders.push(dto as any);
        } else if (!isValid) {
          logger.warn(
            `[Marketplace] ${JSON.stringify({
              code: 'MARKETPLACE_PROVIDER_INVALID',
              provider_id: providerId,
              name: shop.provider_name || shop.shop_name || 'Unnamed Provider',
              errors,
              source: 'server2/marketplace.service',
              timestamp: new Date().toISOString(),
            })}`
          );
        }
      }
    }

    const mappedProducts: ProductData[] = [];
    for (const prod of products) {
      const prodId = asString(prod.product_id || prod._id);
      if (!prodId) {
        logger.warn(
          `[Marketplace] ${JSON.stringify({
            code: 'MARKETPLACE_PRODUCT_INVALID',
            entity_id: String(prod?._id || 'unknown'),
            field: 'product_id',
            reason: 'Missing product_id, and _id on MongoDB document',
            source: 'server2/marketplace.service',
            timestamp: new Date().toISOString(),
          })}`
        );
        continue;
      }
      const inv = inventoryByProductId.get(prodId) ?? null;
      const shop = prod.shop_id ? shopById.get(String(prod.shop_id).trim()) ?? null : null;
      const prodSellerKey = String(prod.seller_id ?? shop?.seller_id ?? '').toLowerCase();
      const prodSellerUser = prodSellerKey ? sellerMap.get(prodSellerKey) || null : null;
      const revSummary = getSummary('product', prodId);
      const { dto, isValid, errors } = buildMarketplaceProduct(prod, inv, shop, revSummary, prodSellerUser);
      if (isValid && (dto.status === 'published' || dto.status === 'approved' || dto.status === 'active')) {
        mappedProducts.push(dto as any);
      } else if (!isValid) {
        logger.warn(
          `[Marketplace] ${JSON.stringify({
            code: 'MARKETPLACE_PRODUCT_INVALID',
            product_id: prodId,
            name: prod.product_name || 'Unnamed Product',
            errors,
            source: 'server2/marketplace.service',
            timestamp: new Date().toISOString(),
          })}`
        );
      }
    }

    const mappedServices: ServiceData[] = [];
    for (const serv of services) {
      const servId = asString(serv.service_id || serv._id);
      if (!servId) {
        logger.warn(
          `[Marketplace] ${JSON.stringify({
            code: 'MARKETPLACE_SERVICE_INVALID',
            entity_id: String(serv?._id || 'unknown'),
            field: 'service_id',
            reason: 'Missing service_id, and _id on MongoDB document',
            source: 'server2/marketplace.service',
            timestamp: new Date().toISOString(),
          })}`
        );
        continue;
      }
      const policy = policyByServiceId.get(servId) ?? null;
      const servShopKey = asString(serv.provider_id || serv.shop_id);
      const shop = servShopKey ? shopById.get(servShopKey) ?? null : null;
      const servSellerKey = String(serv.seller_id ?? shop?.seller_id ?? '').toLowerCase();
      const servSellerUser = servSellerKey ? sellerMap.get(servSellerKey) || null : null;
      const revSummary = getSummary('service', servId);
      const { dto, isValid, errors } = buildMarketplaceService(serv, policy, shop, revSummary, servSellerUser);
      if (isValid && (dto.status === 'published' || dto.status === 'approved' || dto.status === 'active')) {
        mappedServices.push(dto as any);
      } else if (!isValid) {
        logger.warn(
          `[Marketplace] ${JSON.stringify({
            code: 'MARKETPLACE_SERVICE_INVALID',
            service_id: servId,
            name: serv.service_name || serv.serviceName || 'Unnamed Service',
            errors,
            source: 'server2/marketplace.service',
            timestamp: new Date().toISOString(),
          })}`
        );
      }
    }

    logger.info(`[Marketplace] Catalog built — shops: ${mappedShops.length}, products: ${mappedProducts.length}, services: ${mappedServices.length}, providers: ${mappedProviders.length}`);

    const isEmpty = mappedShops.length === 0 && mappedProducts.length === 0 && mappedServices.length === 0;
    catalogCache = {
      shops: mappedShops,
      products: mappedProducts,
      services: mappedServices,
      providers: mappedProviders,
      timestamp: isEmpty ? now - CACHE_TTL_MS + 10_000 : now,
    };

    if (isEmpty) {
      logger.warn('[Marketplace] Catalog is empty after full fetch. Check seller1 data and shop_type/seller_id fields on shop documents.');
    }

    return catalogCache;
  } catch (error) {
    if (catalogCache) {
      logger.warn(`[Marketplace] Error reading catalog from MongoDB: ${error instanceof Error ? error.message : error}. Serving stale cache.`);
      return catalogCache;
    }
    logger.error(`[Marketplace] Error reading catalog from MongoDB and no cache available: ${error instanceof Error ? error.message : error}. Returning resilient empty catalog fallback.`);
    return {
      shops: [],
      products: [],
      services: [],
      providers: [],
      timestamp: now - CACHE_TTL_MS + 5_000,
    };
  }
}

async function getOrFetchCatalog(): Promise<CatalogCache> {
  if (isCatalogFresh(catalogCache)) {
    return catalogCache;
  }

  return cacheService.getOrSet<CatalogCache>(CATALOG_CACHE_KEY, CACHE_TTL_MS, async () => {
    const fresh = await buildAuthoritativeCatalog();
    catalogCache = fresh;
    return fresh;
  });
}

function buildExactLookup(fields: string[], value: string): any[] {
  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();
  const upper = trimmed.toUpperCase();
  const candidates = Array.from(new Set([trimmed, lower, upper].filter(Boolean)));
  return fields.map((field) => ({ [field]: candidates.length === 1 ? candidates[0] : { $in: candidates } }));
}

function buildCaseInsensitiveLookup(fields: string[], value: string): any[] {
  const trimmed = value.trim();
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`^${escaped}$`, 'i');
  return fields.map((field) => ({ [field]: regex }));
}

async function findOneExactThenInsensitive(
  collection: any,
  fields: string[],
  value: string,
): Promise<any> {
  const exactMatch = await collection.findOne({ $or: buildExactLookup(fields, value) });
  if (exactMatch) {
    return exactMatch;
  }
  return collection.findOne({ $or: buildCaseInsensitiveLookup(fields, value) });
}

async function invalidateMarketplaceCaches(): Promise<void> {
  catalogCache = null;
  await cacheService.delByPrefix('marketplace:');
}

// --- Marketplace Service Interface (Zero Duplicate Storage in Buyer DB) ---
export const marketplaceService = {
  // --- Buyer Queries (Served dynamically with TTL + single-flight + Redis caching) ---
  async getShops(): Promise<ShopData[]> {
    const catalog = await getOrFetchCatalog();
    return catalog.shops;
  },

  async queryShops(params: CatalogQueryParams): Promise<PaginatedResult<ShopData | Partial<ShopData>>> {
    const shops = await this.getShops();
    const paginated = filterAndPaginateItems(shops, params, {
      searchFields: (s) => [s.shop_name, s.name, s.shop_city, s.seller_space_categories, s.tagline],
      category: (s) => s.seller_space_categories ?? [],
      subCategory: (s) => s.seller_space_subcategories ?? [],
      shopId: (s) => s.shop_id || s.id,
      rating: (s) => s.rating || 0,
      popular: (s) => s.stats?.ordersCompleted || s.reviewsCount || 0,
      createdAt: (s) => s.createdAt || '',
    });

    if (!params.compact) {
      return paginated;
    }

    return {
      ...paginated,
      items: paginated.items.map(toCompactShop),
    };
  },

  async getShopById(idOrSlug: string): Promise<ShopData | null> {
    const target = idOrSlug.trim().toLowerCase();
    if (!target) return null;

    if (isCatalogFresh(catalogCache)) {
      const found = catalogCache.shops.find(
        (s) =>
          (s.id && s.id.toLowerCase() === target) ||
          (s.shop_id && s.shop_id.toLowerCase() === target) ||
          (s.slug && s.slug.toLowerCase() === target)
      );
      if (found) return found;
    }

    try {
      const db = await waitForMongo();
      if (db) {
        const shop = await findOneExactThenInsensitive(
          db.collection('shops'),
          ['shop_id', 'shop_slug', 'slug'],
          idOrSlug,
        );
        if (shop) {
          const shopId = asString(shop.shop_id || shop._id);
          const sellerId = asString(shop.seller_id);
          const [sellerMap, productsCount, ordersCompletedCount, revSummary] = await Promise.all([
            sellerId ? fetchSellerUsersMap([sellerId]) : Promise.resolve(new Map<string, any>()),
            db.collection('products').countDocuments({
              $and: [
                { shop_id: shopId },
                {
                  $or: [
                    { status: { $in: ['active', 'published', 'approved'] } },
                    { product_status: { $in: ['active', 'published', 'approved'] } },
                    { $and: [{ status: { $exists: false } }, { product_status: { $exists: false } }] },
                  ],
                },
              ],
            }),
            prisma.order.count({
              where: {
                shop_id: shopId,
                OR: [{ order_status: 'delivered' }, { order_status: 'completed' }, { order_shipping_status: 'delivered' }],
              },
            }).catch(() => 0),
            getReviewsSummary('shop', shopId),
          ]);
          const sellerKey = sellerId.toLowerCase();
          const sellerUser = sellerKey ? sellerMap.get(sellerKey) || null : null;
          const { dto, isValid } = buildMarketplaceShop(shop, sellerUser, productsCount, revSummary, ordersCompletedCount);
          if (isValid) {
            return dto as any;
          }
        }
      }
    } catch (err) {
      logger.warn(`Direct shop lookup failed for ${target}: ${err instanceof Error ? err.message : err}`);
    }

    return null;
  },

  async getProducts(): Promise<ProductData[]> {
    const catalog = await getOrFetchCatalog();
    return catalog.products;
  },

  async queryProducts(params: CatalogQueryParams): Promise<PaginatedResult<ProductData | Partial<ProductData>>> {
    const products = await this.getProducts();
    const paginated = filterAndPaginateItems(products, params, {
      searchFields: (p) => [p.product_name, p.name, p.brand, p.category, p.subCategory, p.tags],
      category: (p) => [p.category, p.product_category_id || ''],
      subCategory: (p) => [p.subCategory, p.product_subcategory_id || ''],
      shopId: (p) => p.shop_id || p.shopId || '',
      price: (p) =>
        p.product_discount_price && p.product_discount_price > 0
          ? p.product_discount_price
          : p.product_price || 0,
      rating: (p) => p.rating || 0,
      popular: (p) => p.soldCount || p.reviewsCount || 0,
      createdAt: (p) => p.createdAt || '',
    });

    if (!params.compact) {
      return paginated;
    }

    return {
      ...paginated,
      items: paginated.items.map(toCompactProduct),
    };
  },

  async getProductById(idOrSlug: string): Promise<ProductData | null> {
    const target = idOrSlug.trim().toLowerCase();
    if (!target) return null;

    if (isCatalogFresh(catalogCache)) {
      const found = catalogCache.products.find(
        (p) =>
          (p.id && p.id.toLowerCase() === target) ||
          (p.product_id && p.product_id.toLowerCase() === target) ||
          (p.slug && p.slug.toLowerCase() === target)
      );
      if (found) return found;
    }

    try {
      const db = await waitForMongo();
      if (db) {
        const product = await findOneExactThenInsensitive(
          db.collection('products'),
          ['product_id', 'product_slug', 'slug'],
          idOrSlug,
        );
        if (product) {
          const prodId = asString(product.product_id || product._id);
          const shopId = asString(product.shop_id);
          const [inventory, shop, revSummary] = await Promise.all([
            db.collection('price_inventory_management').findOne({ product_id: prodId }),
            shopId ? db.collection('shops').findOne({ shop_id: shopId }) : Promise.resolve(null),
            getReviewsSummary('product', prodId),
          ]);
          const prodSellerKey = String(product.seller_id ?? shop?.seller_id ?? '').trim();
          const sellerMap = prodSellerKey ? await fetchSellerUsersMap([prodSellerKey]) : new Map<string, any>();
          const prodSellerUser = prodSellerKey ? sellerMap.get(prodSellerKey.toLowerCase()) || null : null;
          const { dto, isValid } = buildMarketplaceProduct(product, inventory, shop, revSummary, prodSellerUser);
          if (isValid) {
            return dto as any;
          }
        }
      }
    } catch (err) {
      logger.warn(`Direct product lookup failed for ${target}: ${err instanceof Error ? err.message : err}`);
    }

    return null;
  },

  /**
   * Batched product lookup for cart/wishlist/checkout (2 Mongo queries total instead of 5*N).
   */
  async getProductsByIds(productIds: string[]): Promise<Map<string, ProductData>> {
    const result = new Map<string, ProductData>();
    const uniqueIds = Array.from(new Set(productIds.map((id) => id.trim()).filter(Boolean)));
    if (uniqueIds.length === 0) return result;

    if (isCatalogFresh(catalogCache)) {
      const targetSet = new Set(uniqueIds.map((id) => id.toLowerCase()));
      for (const p of catalogCache.products) {
        const key = (p.product_id || p.id || '').toLowerCase();
        if (key && targetSet.has(key)) {
          result.set(p.product_id || p.id, p);
        }
      }
      if (result.size === uniqueIds.length) {
        return result;
      }
    }

    const db = await waitForMongo();
    if (!db) return result;

    const missingIds = uniqueIds.filter((id) => !result.has(id));
    if (missingIds.length === 0) return result;

    const [productDocs, inventoryDocs] = await Promise.all([
      db.collection('products').find({ product_id: { $in: missingIds } }).toArray(),
      db.collection('price_inventory_management').find({ product_id: { $in: missingIds } }).toArray(),
    ]);

    const invMap = new Map<string, any>();
    for (const inv of inventoryDocs) {
      if (inv.product_id) invMap.set(String(inv.product_id), inv);
    }

    for (const doc of productDocs) {
      const prodId = asString(doc.product_id || doc._id);
      if (!prodId) continue;
      const { dto, isValid } = buildMarketplaceProduct(
        doc,
        invMap.get(prodId) ?? null,
        null,
        { averageRating: 0, totalReviews: 0 },
        null,
      );
      if (isValid) {
        result.set(prodId, dto as ProductData);
      }
    }

    return result;
  },

  async getServices(): Promise<ServiceData[]> {
    const catalog = await getOrFetchCatalog();
    return catalog.services;
  },

  async queryServices(params: CatalogQueryParams): Promise<PaginatedResult<ServiceData | Partial<ServiceData>>> {
    const services = await this.getServices();
    const paginated = filterAndPaginateItems(services, params, {
      searchFields: (s) => [s.service_name, s.name, s.category, s.subCategory, s.tags],
      category: (s) => [s.category, s.service_category_id || ''],
      subCategory: (s) => [s.subCategory, s.service_subcategory_id || ''],
      providerId: (s) => s.provider_id || s.providerId || '',
      price: (s) => s.pricing?.basePrice ?? s.service_price ?? 0,
      rating: (s) => s.rating || 0,
      popular: (s) => s.bookingCount || s.reviewsCount || 0,
      createdAt: (s) => s.createdAt || '',
    });

    if (!params.compact) {
      return paginated;
    }

    return {
      ...paginated,
      items: paginated.items.map(toCompactService),
    };
  },

  async getServiceById(idOrSlug: string): Promise<ServiceData | null> {
    const target = idOrSlug.trim().toLowerCase();
    if (!target) return null;

    if (isCatalogFresh(catalogCache)) {
      const found = catalogCache.services.find(
        (s) =>
          (s.id && s.id.toLowerCase() === target) ||
          (s.service_id && s.service_id.toLowerCase() === target) ||
          (s.slug && s.slug.toLowerCase() === target)
      );
      if (found) return found;
    }

    try {
      const db = await waitForMongo();
      if (db) {
        const service = await findOneExactThenInsensitive(
          db.collection('services'),
          ['service_id', 'service_slug', 'slug'],
          idOrSlug,
        );
        if (service) {
          const servId = asString(service.service_id || service._id);
          const shopId = asString(service.provider_id || service.shop_id);
          const [policy, shop, revSummary] = await Promise.all([
            db.collection('price_policies_management').findOne({ service_id: servId }),
            shopId ? db.collection('shops').findOne({ $or: [{ provider_id: shopId }, { shop_id: shopId }] }) : Promise.resolve(null),
            getReviewsSummary('service', servId),
          ]);
          const servSellerKey = String(service.seller_id ?? shop?.seller_id ?? '').trim();
          const sellerMap = servSellerKey ? await fetchSellerUsersMap([servSellerKey]) : new Map<string, any>();
          const servSellerUser = servSellerKey ? sellerMap.get(servSellerKey.toLowerCase()) || null : null;
          const { dto, isValid } = buildMarketplaceService(service, policy, shop, revSummary, servSellerUser);
          if (isValid) {
            return dto as any;
          }
        }
      }
    } catch (err) {
      logger.warn(`Direct service lookup failed for ${target}: ${err instanceof Error ? err.message : err}`);
    }

    return null;
  },

  /**
   * Batched service lookup for cart/wishlist/bookings (2 Mongo queries total instead of 5*N).
   */
  async getServicesByIds(serviceIds: string[]): Promise<Map<string, ServiceData>> {
    const result = new Map<string, ServiceData>();
    const uniqueIds = Array.from(new Set(serviceIds.map((id) => id.trim()).filter(Boolean)));
    if (uniqueIds.length === 0) return result;

    if (isCatalogFresh(catalogCache)) {
      const targetSet = new Set(uniqueIds.map((id) => id.toLowerCase()));
      for (const s of catalogCache.services) {
        const key = (s.service_id || s.id || '').toLowerCase();
        if (key && targetSet.has(key)) {
          result.set(s.service_id || s.id, s);
        }
      }
      if (result.size === uniqueIds.length) {
        return result;
      }
    }

    const db = await waitForMongo();
    if (!db) return result;

    const missingIds = uniqueIds.filter((id) => !result.has(id));
    if (missingIds.length === 0) return result;

    const [serviceDocs, policyDocs] = await Promise.all([
      db.collection('services').find({ service_id: { $in: missingIds } }).toArray(),
      db.collection('price_policies_management').find({ service_id: { $in: missingIds } }).toArray(),
    ]);

    const policyMap = new Map<string, any>();
    for (const pol of policyDocs) {
      if (pol.service_id) policyMap.set(String(pol.service_id), pol);
    }

    for (const doc of serviceDocs) {
      const servId = asString(doc.service_id || doc._id);
      if (!servId) continue;
      const { dto, isValid } = buildMarketplaceService(
        doc,
        policyMap.get(servId) ?? null,
        null,
        { averageRating: 0, totalReviews: 0 },
        null,
      );
      if (isValid) {
        result.set(servId, dto as ServiceData);
      }
    }

    return result;
  },

  async getProviders(): Promise<ServiceProviderData[]> {
    const catalog = await getOrFetchCatalog();
    return catalog.providers;
  },

  async queryProviders(params: CatalogQueryParams): Promise<PaginatedResult<ServiceProviderData | Partial<ServiceProviderData>>> {
    const providers = await this.getProviders();
    const paginated = filterAndPaginateItems(providers, params, {
      searchFields: (p) => [p.provider_name, p.name, p.seller_space_categories, p.tagline, p.serviceAreas],
      category: (p) => p.seller_space_categories ?? [],
      subCategory: (p) => p.seller_space_subcategories ?? [],
      providerId: (p) => p.provider_id || p.id,
      rating: (p) => p.rating || 0,
      popular: (p) => p.stats?.jobsCompleted || p.reviewsCount || 0,
      createdAt: (p) => (p as any).createdAt || '',
    });

    if (!params.compact) {
      return paginated;
    }

    return {
      ...paginated,
      items: paginated.items.map(toCompactProvider),
    };
  },

  async getProviderById(idOrSlug: string): Promise<ServiceProviderData | null> {
    const target = idOrSlug.trim().toLowerCase();
    if (!target) return null;

    if (isCatalogFresh(catalogCache)) {
      const found = catalogCache.providers.find(
        (p) =>
          (p.id && p.id.toLowerCase() === target) ||
          (p.provider_id && p.provider_id.toLowerCase() === target) ||
          (p.slug && p.slug.toLowerCase() === target)
      );
      if (found) return found;
    }

    try {
      const db = await waitForMongo();
      if (db) {
        const shop = await findOneExactThenInsensitive(
          db.collection('shops'),
          ['provider_id', 'shop_id', 'provider_slug', 'shop_slug', 'slug'],
          idOrSlug,
        );
        if (shop) {
          const providerId = asString(shop.provider_id || shop.shop_id || shop._id);
          const sellerId = asString(shop.seller_id);
          const [sellerMap, servicesCount, jobsCompletedCount, revSummary] = await Promise.all([
            sellerId ? fetchSellerUsersMap([sellerId]) : Promise.resolve(new Map<string, any>()),
            db.collection('services').countDocuments({
              $and: [
                { $or: [{ provider_id: providerId }, { shop_id: providerId }] },
                {
                  $or: [
                    { status: { $in: ['active', 'published', 'approved'] } },
                    { service_status: { $in: ['active', 'published', 'approved'] } },
                    { $and: [{ status: { $exists: false } }, { service_status: { $exists: false } }] },
                  ],
                },
              ],
            }),
            prisma.booking.count({
              where: {
                provider_id: providerId,
                OR: [{ status: 'completed' }, { completion_status: 'completed' }],
              },
            }).catch(() => 0),
            getReviewsSummary('provider', providerId),
          ]);
          const sellerKey = sellerId.toLowerCase();
          const sellerUser = sellerKey ? sellerMap.get(sellerKey) || null : null;
          const { dto, isValid } = buildMarketplaceProvider(shop, sellerUser, servicesCount, revSummary, jobsCompletedCount);
          if (isValid) {
            return dto as any;
          }
        }
      }
    } catch (err) {
      logger.warn(`Direct provider lookup failed for ${target}: ${err instanceof Error ? err.message : err}`);
    }

    return null;
  },

  /**
   * Resolves a shop/provider's seller_id, shop_id, and provider_id via a single
   * indexed lookup instead of loading the entire catalog.
   */
  async getShopSellerAliases(identifier: string): Promise<{
    seller_id: string | null;
    shop_id: string | null;
    provider_id: string | null;
  }> {
    const trimmed = identifier.trim();
    if (!trimmed) {
      return { seller_id: null, shop_id: null, provider_id: null };
    }

    if (isCatalogFresh(catalogCache)) {
      const upper = trimmed.toUpperCase();
      const matchedShop = catalogCache.shops.find(
        (s) =>
          (s.shop_id && s.shop_id.toUpperCase() === upper) ||
          (s.seller_id && s.seller_id.toUpperCase() === upper),
      );
      const matchedProvider = catalogCache.providers.find(
        (p) =>
          (p.provider_id && p.provider_id.toUpperCase() === upper) ||
          (p.seller_id && p.seller_id.toUpperCase() === upper),
      );
      if (matchedShop || matchedProvider) {
        return {
          seller_id: matchedShop?.seller_id || matchedProvider?.seller_id || null,
          shop_id: matchedShop?.shop_id || null,
          provider_id: matchedProvider?.provider_id || null,
        };
      }
    }

    try {
      const db = await waitForMongo();
      if (!db) return { seller_id: null, shop_id: null, provider_id: null };

      const doc = await db.collection('shops').findOne(
        {
          $or: buildExactLookup(['shop_id', 'provider_id', 'seller_id'], trimmed),
        },
        { projection: { seller_id: 1, shop_id: 1, provider_id: 1 } },
      );

      if (!doc) return { seller_id: null, shop_id: null, provider_id: null };
      return {
        seller_id: typeof doc.seller_id === 'string' ? doc.seller_id : null,
        shop_id: typeof doc.shop_id === 'string' ? doc.shop_id : null,
        provider_id: typeof doc.provider_id === 'string' ? doc.provider_id : null,
      };
    } catch {
      return { seller_id: null, shop_id: null, provider_id: null };
    }
  },

  // --- Real-time Sync Event Invalidation (Event-Driven CQRS Invalidation & Orphan Cascade) ---
  async syncProduct(product_id: string, _payload?: any, eventType?: string): Promise<void> {
    logger.info(`[Marketplace Sync] Invalidating catalog cache due to product event (${eventType || 'ProductUpdated'}) for: ${product_id}`);
    await invalidateMarketplaceCaches();

    const event_type = String(eventType || '').toLowerCase();
    if (event_type === 'productdeleted' || event_type === 'product:deleted' || event_type === 'product_deleted') {
      try {
        const deleted = await prisma.buyerCart.deleteMany({
          where: { item_id: product_id },
        });
        if (deleted.count > 0) {
          logger.info(`[Marketplace Sync] Cascade cleaned up ${deleted.count} orphaned cart/watchlist items for deleted product: ${product_id}`);
        }
      } catch (err) {
        logger.error(err, `[Marketplace Sync] Failed to cascade delete cart items for deleted product: ${product_id}`);
      }
    }
  },

  async syncService(service_id: string, payload?: unknown, eventType?: string): Promise<void> {
    void payload;
    logger.info(`[Marketplace Sync] Invalidating catalog cache due to service event (${eventType || 'ServiceUpdated'}) for: ${service_id}`);
    await invalidateMarketplaceCaches();

    const event_type = String(eventType || '').toLowerCase();
    if (event_type === 'servicedeleted' || event_type === 'service:deleted' || event_type === 'service_deleted') {
      try {
        const deleted = await prisma.buyerCart.deleteMany({
          where: { item_id: service_id },
        });
        if (deleted.count > 0) {
          logger.info(`[Marketplace Sync] Cascade cleaned up ${deleted.count} orphaned cart/watchlist items for deleted service: ${service_id}`);
        }
      } catch (err) {
        logger.error(err, `[Marketplace Sync] Failed to cascade delete cart items for deleted service: ${service_id}`);
      }
    }
  },

  async syncShopOrProvider(shop_id: string, payload?: unknown): Promise<void> {
    void payload;
    logger.info(`[Marketplace Sync] Invaliding catalog cache due to shop/provider event for: ${shop_id}`);
    await invalidateMarketplaceCaches();
  },

  async syncReview(review_id: string, payload?: unknown): Promise<void> {
    void payload;
    logger.info(`[Marketplace Sync] Invaliding catalog cache due to review event for: ${review_id}`);
    await invalidateMarketplaceCaches();
  },

  // --- Categories Dynamic Aggregations ---
  async getCategories(): Promise<{
    product_categories: Array<{ category: string; count: number }>;
    service_categories: Array<{ category: string; count: number }>;
    shop_categories: Array<{ category: string; count: number }>;
    all_categories: Array<{ category: string; type: 'product' | 'service' | 'shop'; count: number }>;
    total_categories: number;
    total_products: number;
    total_services: number;
    total_shops: number;
  }> {
    return cacheService.getOrSet(CATEGORIES_CACHE_KEY, CACHE_TTL_MS, async () => {
      const catalog = await getOrFetchCatalog();

      const productCategoryMap = new Map<string, number>();
      for (const p of catalog.products) {
        const cat = p.category || 'general';
        productCategoryMap.set(cat, (productCategoryMap.get(cat) || 0) + 1);
      }

      const serviceCategoryMap = new Map<string, number>();
      for (const s of catalog.services) {
        const cat = s.category || 'general';
        serviceCategoryMap.set(cat, (serviceCategoryMap.get(cat) || 0) + 1);
      }

      const shopCategoryMap = new Map<string, number>();
      for (const sh of catalog.shops) {
        const cats = sh.seller_space_categories || [];
        for (const c of cats) {
          if (c) {
            shopCategoryMap.set(c, (shopCategoryMap.get(c) || 0) + 1);
          }
        }
      }

      const product_categories = Array.from(productCategoryMap.entries()).map(([category, count]) => ({
        category,
        count,
      }));

      const service_categories = Array.from(serviceCategoryMap.entries()).map(([category, count]) => ({
        category,
        count,
      }));

      const shop_categories = Array.from(shopCategoryMap.entries()).map(([category, count]) => ({
        category,
        count,
      }));

      const all_categories = [
        ...product_categories.map((c) => ({ ...c, type: 'product' as const })),
        ...service_categories.map((c) => ({ ...c, type: 'service' as const })),
        ...shop_categories.map((c) => ({ ...c, type: 'shop' as const })),
      ];

      return {
        product_categories,
        service_categories,
        shop_categories,
        all_categories,
        total_categories: all_categories.length,
        total_products: catalog.products.length,
        total_services: catalog.services.length,
        total_shops: catalog.shops.length,
      };
    });
  },

  // --- Dynamic Platform Metrics Resolution (CMS & About Us) ---
  async getPlatformMetrics(): Promise<{
    total_buyers: number;
    total_merchants: number;
    total_shops: number;
    total_products: number;
    total_services: number;
    total_hubs: number;
    average_rating: number;
    total_reviews: number;
  }> {
    return cacheService.getOrSet(METRICS_CACHE_KEY, CACHE_TTL_MS, async () => {
      const [catalog, total_buyers] = await Promise.all([
        getOrFetchCatalog(),
        prisma.buyerUser.count().catch(() => 0),
      ]);
      const total_merchants = catalog.shops.length;
      const total_shops = catalog.shops.length;
      const total_products = catalog.products.length;
      const total_services = catalog.services.length;

      const hubSet = new Set<string>();
      for (const sh of catalog.shops) {
        const city = (sh as any).shop_city || (sh as any).city;
        if (typeof city === 'string' && city.trim()) {
          hubSet.add(city.toLowerCase().trim());
        }
        const areas = (sh as any).serviceAreas;
        if (Array.isArray(areas)) {
          for (const area of areas) {
            if (area && typeof area === 'string' && area.trim()) {
              hubSet.add(area.toLowerCase().trim());
            }
          }
        }
      }
      for (const s of catalog.services) {
        if (Array.isArray(s.serviceAreas)) {
          for (const area of s.serviceAreas) {
            if (area && typeof area === 'string' && area.trim()) {
              hubSet.add(area.toLowerCase().trim());
            }
          }
        }
      }
      const total_hubs = hubSet.size;

      let ratingSum = 0;
      let ratingCount = 0;
      const allCatalogEntities = [
        ...catalog.shops,
        ...catalog.products,
        ...catalog.services,
        ...catalog.providers,
      ];

      for (const item of allCatalogEntities) {
        const r = Number(item.rating || 0);
        const c = Number((item as any).reviewsCount ?? (item as any).reviews_count ?? 0);
        if (r > 0 && c > 0) {
          ratingSum += r * c;
          ratingCount += c;
        }
      }

      const average_rating = ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : 0.0;

      return {
        total_buyers,
        total_merchants,
        total_shops,
        total_products,
        total_services,
        total_hubs,
        average_rating,
        total_reviews: ratingCount,
      };
    });
  },

  // --- Full Rebuild (Invalidates cache & returns fresh live counts from Seller backend) ---
  async rebuildAllMarketplace(): Promise<{ shops: number; providers: number; products: number; services: number }> {
    await invalidateMarketplaceCaches();
    const fresh = await getOrFetchCatalog();
    return {
      shops: fresh.shops.length,
      providers: fresh.providers.length,
      products: fresh.products.length,
      services: fresh.services.length
    };
  },

  // --- Admin Query for Monitoring ---
  async getAdminMarketplaceItems(filters: { entityType?: string; isValid?: boolean; syncStatus?: string }) {
    const catalog = await getOrFetchCatalog();
    const type = filters.entityType || 'product';

    if (type === 'product') {
      return catalog.products;
    } else if (type === 'service') {
      return catalog.services;
    } else if (type === 'shop') {
      return catalog.shops;
    } else {
      return catalog.providers;
    }
  }
};
