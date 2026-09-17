import mongoose from 'mongoose';

import { prisma } from '../../config/db';
import { connectMongoWithRetry } from '../../config/db';
import { logger } from '../../config/logger';
import { urlsConfig } from '../../config/urls.config';
import { authConfig } from '../../config/auth.config';
import {
  mapProductToMarketplace,
  mapServiceToMarketplace,
  mapShopToMarketplace,
  mapProviderToMarketplace
} from './marketplace.mapper';

// --- Re-export Types for Backward Compatibility ---
export type ShopTag = {
  name: string;
  color: string;
};

export type ShopData = {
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
  categories: string[];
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
  categories: string[];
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
    const aggregationResult = await db.collection('reviews').aggregate([
      {
        $match: {
          targetType: entityType,
          targetId: entityId,
          status: 'published'
        }
      },
      {
        $group: {
          _id: null,
          averageRating: { $avg: { $toDouble: '$rating' } },
          totalReviews: { $sum: 1 }
        }
      }
    ]).toArray();

    if (!aggregationResult || aggregationResult.length === 0) {
      return { averageRating: 0, totalReviews: 0 };
    }

    const { averageRating, totalReviews } = aggregationResult[0] as any;
    return {
      averageRating: Number((averageRating || 0).toFixed(2)),
      totalReviews: totalReviews || 0
    };
  } catch (error: any) {
    logger.error(error, `Failed to aggregate reviews for ${entityType} ${entityId}`);
    return { averageRating: 0, totalReviews: 0 };
  }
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
const CACHE_TTL_MS = 300000; // 5 minutes TTL (invalidated instantly by sync events)

async function waitForMongo(maxWaitMs = 5000): Promise<typeof mongoose.connection.db | null> {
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

async function fetchSellerUsersMap(): Promise<Map<string, any>> {
  const sellerMap = new Map<string, any>();
  const sellerBackendUrl = (urlsConfig.backend?.seller || process.env.SELLER_BACKEND_URL || 'http://localhost:5001').replace(/\/+$/, '');
  const internalKey = (authConfig.internalServiceKeys?.seller || process.env.SELLER_INTERNAL_API_KEY || 'openedtrade-internal-service-key-2026').replace(/^["']|["']$/g, '').trim();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${sellerBackendUrl}/api/internal/sellers`, {
      headers: { 'x-internal-service-key': internalKey },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data: any = await res.json();
      const sellers = data?.data?.sellers || [];
      for (const s of sellers) {
        if (s.sellerId) sellerMap.set(String(s.sellerId).toLowerCase(), s);
        if (s.seller_id) sellerMap.set(String(s.seller_id).toLowerCase(), s);
        if (s.userId) sellerMap.set(String(s.userId).toLowerCase(), s);
        if (s.user_id) sellerMap.set(String(s.user_id).toLowerCase(), s);
      }
    }
  } catch {
    // Non-blocking: will fall back cleanly to MongoDB shopDoc.ownerName / shopDoc.ownerPhotoUrl
  }
  return sellerMap;
}

async function getOrFetchCatalog(): Promise<CatalogCache> {
  const now = Date.now();
  if (catalogCache && now - catalogCache.timestamp < CACHE_TTL_MS) {
    return catalogCache;
  }

  const db = await waitForMongo();
  if (!db) {
    if (catalogCache) {
      logger.warn('[Marketplace] MongoDB unavailable. Serving stale catalog cache.');
      return catalogCache;
    }
    logger.error('[Marketplace] MongoDB unavailable and no stale cache available. Returning empty catalog.');
    // Return empty but with a very short TTL (10s) so we retry soon
    return {
      shops: [],
      products: [],
      services: [],
      providers: [],
      timestamp: now - CACHE_TTL_MS + 10_000,
    };
  }

  try {
    // Visibility system: seller1 only stores 'active' | 'inactive' on products/services.
    // Shops also use 'draft' | 'suspended' | 'archived'.
    // We do NOT filter on `visibility` because that field does not exist in seller1 schemas.
    const activeStatusFilter = {
      status: { $in: ['active', 'published', 'approved'] },
    };

    const [shops, products, inventories, services, policies, sellerMap] = await Promise.all([
      db.collection('shops').find(activeStatusFilter).toArray(),
      db.collection('products').find(activeStatusFilter).toArray(),
      db.collection('price_inventory_management').find({}).toArray(),
      db.collection('services').find(activeStatusFilter).toArray(),
      db.collection('price_policies_management').find({}).toArray(),
      fetchSellerUsersMap(),
    ]);

    logger.info(`[Marketplace] Raw catalog fetched — shops: ${shops.length}, products: ${products.length}, services: ${services.length}, seller users mapped: ${sellerMap.size}`);

    const mappedShops: ShopData[] = [];
    const mappedProviders: ServiceProviderData[] = [];

    for (const shop of shops) {
      if (!shop?.shopId) {
        logger.warn(`[Marketplace] Shop skipped — missing shopId on doc _id=${shop?._id}`);
        continue;
      }
      const productsCount = products.filter((p: any) => p.shopId === shop.shopId && (p.status === 'active' || p.status === 'published')).length;
      const servicesCount = services.filter((s: any) => s.shopId === shop.shopId && (s.status === 'active' || s.status === 'published')).length;

      const normType = String(shop.spaceType || '').toLowerCase().trim();
      const isGoods = normType === 'goods' || normType === 'hybrid' || normType === 'hybrid_seller' || normType === '';
      const isServices = normType === 'service' || normType === 'services' || normType === 'hybrid' || normType === 'hybrid_seller';

      if (!isGoods && !isServices) {
        logger.warn(`[Marketplace] Shop ${shop.shopId} skipped — unrecognized spaceType: "${shop.spaceType}". Expected: goods | services | hybrid | hybrid_seller.`);
      }

      const sellerUser =
        (shop.sellerId && sellerMap.get(String(shop.sellerId).toLowerCase())) ||
        (shop.sellerUserId && sellerMap.get(String(shop.sellerUserId).toLowerCase())) ||
        (shop.userId && sellerMap.get(String(shop.userId).toLowerCase())) ||
        null;

      if (isGoods) {
        const revSummary = await getReviewsSummary('shop', shop.shopId);
        const { dto, isValid, errors } = mapShopToMarketplace(shop, sellerUser, productsCount, revSummary);
        if (isValid && (dto.status === 'published' || dto.status === 'approved' || dto.status === 'active')) {
          mappedShops.push(dto as any);
        } else if (!isValid) {
          logger.warn(`[Marketplace] Shop ${shop.shopId} ("${shop.spaceName}") dropped — mapper errors: ${errors.join(' | ')}`);
        }
      }

      if (isServices) {
        const revSummary = await getReviewsSummary('provider', shop.shopId);
        const { dto, isValid, errors } = mapProviderToMarketplace(shop, sellerUser, servicesCount, revSummary);
        if (isValid && (dto.status === 'published' || dto.status === 'approved' || dto.status === 'active')) {
          mappedProviders.push(dto as any);
        } else if (!isValid) {
          logger.warn(`[Marketplace] Provider ${shop.shopId} ("${shop.spaceName}") dropped — mapper errors: ${errors.join(' | ')}`);
        }
      }
    }

    const mappedProducts: ProductData[] = [];
    for (const prod of products) {
      if (!prod?.product_id) {
        logger.warn(`[Marketplace] Product skipped — missing product_id on doc _id=${prod?._id}`);
        continue;
      }
      const inv = inventories.find((i: any) => i.productId === prod.product_id) || null;
      const shop = shops.find((s: any) => s.shopId === prod.shopId) || null;
      const prodSellerUser =
        (prod.sellerId && sellerMap.get(String(prod.sellerId).toLowerCase())) ||
        (shop?.sellerId && sellerMap.get(String(shop.sellerId).toLowerCase())) ||
        null;
      const revSummary = await getReviewsSummary('product', prod.product_id);
      const { dto, isValid, errors } = mapProductToMarketplace(prod, inv, shop, revSummary, prodSellerUser);
      if (isValid && (dto.status === 'published' || dto.status === 'approved' || dto.status === 'active')) {
        mappedProducts.push(dto as any);
      } else if (!isValid) {
        logger.warn(`[Marketplace] Product ${prod.product_id} ("${prod.productName}") dropped — mapper errors: ${errors.join(' | ')}`);
      }
    }

    const mappedServices: ServiceData[] = [];
    for (const serv of services) {
      if (!serv?.service_id) {
        logger.warn(`[Marketplace] Service skipped — missing service_id on doc _id=${serv?._id}`);
        continue;
      }
      const policy = policies.find((p: any) => p.serviceId === serv.service_id) || null;
      const shop = shops.find((s: any) => s.shopId === serv.shopId) || null;
      const servSellerUser =
        (serv.sellerId && sellerMap.get(String(serv.sellerId).toLowerCase())) ||
        (shop?.sellerId && sellerMap.get(String(shop.sellerId).toLowerCase())) ||
        null;
      const revSummary = await getReviewsSummary('service', serv.service_id);
      const { dto, isValid, errors } = mapServiceToMarketplace(serv, policy, shop, revSummary, servSellerUser);
      if (isValid && (dto.status === 'published' || dto.status === 'approved' || dto.status === 'active')) {
        mappedServices.push(dto as any);
      } else if (!isValid) {
        logger.warn(`[Marketplace] Service ${serv.service_id} ("${serv.serviceName}") dropped — mapper errors: ${errors.join(' | ')}`);
      }
    }

    logger.info(`[Marketplace] Catalog built — shops: ${mappedShops.length}, products: ${mappedProducts.length}, services: ${mappedServices.length}, providers: ${mappedProviders.length}`);

    const isEmpty = mappedShops.length === 0 && mappedProducts.length === 0 && mappedServices.length === 0;
    catalogCache = {
      shops: mappedShops,
      products: mappedProducts,
      services: mappedServices,
      providers: mappedProviders,
      // If catalog is empty, shorten TTL to 30s so we retry sooner (DB may have just been seeded)
      timestamp: isEmpty ? now - CACHE_TTL_MS + 30_000 : now,
    };

    if (isEmpty) {
      logger.warn('[Marketplace] Catalog is empty after full fetch. Check seller1 data and spaceType/sellerId fields on shop documents.');
    }

    return catalogCache;
  } catch (error) {
    if (catalogCache) {
      logger.warn(`[Marketplace] Error reading catalog from MongoDB: ${error instanceof Error ? error.message : error}. Serving stale cache.`);
      return catalogCache;
    }
    throw error;
  }
}

// --- Marketplace Service Interface (Zero Duplicate Storage in Buyer DB) ---
export const marketplaceService = {
  // --- Buyer Queries (Served dynamically from Seller1 with in-memory caching) ---
  async getShops(): Promise<ShopData[]> {
    const catalog = await getOrFetchCatalog();
    return catalog.shops;
  },

  async getShopById(idOrSlug: string): Promise<ShopData | null> {
    const target = idOrSlug.trim().toLowerCase();
    if (!target) return null;

    let catalog = await getOrFetchCatalog();
    let found = catalog.shops.find(
      (s) => s.id.toLowerCase() === target || s.slug.toLowerCase() === target
    );

    if (!found) {
      catalogCache = null;
      catalog = await getOrFetchCatalog();
      found = catalog.shops.find(
        (s) => s.id.toLowerCase() === target || s.slug.toLowerCase() === target
      );
    }

    return found || null;
  },

  async getProducts(): Promise<ProductData[]> {
    const catalog = await getOrFetchCatalog();
    return catalog.products;
  },

  async getProductById(idOrSlug: string): Promise<ProductData | null> {
    const target = idOrSlug.trim().toLowerCase();
    if (!target) return null;

    let catalog = await getOrFetchCatalog();
    let found = catalog.products.find(
      (p) => p.id.toLowerCase() === target || p.slug.toLowerCase() === target
    );

    if (!found) {
      // Live on-demand lookup from Shared MongoDB (Option A: Single Source of Truth)
      try {
        const db = mongoose.connection.db;
        if (db) {
          const product = await db.collection('products').findOne({
            $or: [{ product_id: target }, { slug: target }]
          });
          if (product?.product_id) {
            const [inventory, shop] = await Promise.all([
              db.collection('price_inventory_management').findOne({ productId: product.product_id }),
              db.collection('shops').findOne({ shopId: product.shopId }),
            ]);
            const revSummary = await getReviewsSummary('product', product.product_id);
            const { dto, isValid } = mapProductToMarketplace(product, inventory, shop, revSummary, null);
            if (isValid) {
              found = dto as any;
              if (catalogCache && found) {
                catalogCache.products.push(found);
              }
            }
          }
        }
      } catch (err) {
        logger.warn(`Direct product lookup failed for ${target}: ${err instanceof Error ? err.message : err}`);
      }
    }

    if (!found) {
      // Full fallback refresh in case cache is completely stale
      catalogCache = null;
      catalog = await getOrFetchCatalog();
      found = catalog.products.find(
        (p) => p.id.toLowerCase() === target || p.slug.toLowerCase() === target
      );
    }

    return found || null;
  },

  async getServices(): Promise<ServiceData[]> {
    const catalog = await getOrFetchCatalog();
    return catalog.services;
  },

  async getServiceById(idOrSlug: string): Promise<ServiceData | null> {
    const target = idOrSlug.trim().toLowerCase();
    if (!target) return null;

    let catalog = await getOrFetchCatalog();
    let found = catalog.services.find(
      (s) => s.id.toLowerCase() === target || s.slug.toLowerCase() === target
    );

    if (!found) {
      catalogCache = null;
      catalog = await getOrFetchCatalog();
      found = catalog.services.find(
        (s) => s.id.toLowerCase() === target || s.slug.toLowerCase() === target
      );
    }

    return found || null;
  },

  async getProviders(): Promise<ServiceProviderData[]> {
    const catalog = await getOrFetchCatalog();
    return catalog.providers;
  },

  async getProviderById(idOrSlug: string): Promise<ServiceProviderData | null> {
    const target = idOrSlug.trim().toLowerCase();
    if (!target) return null;

    let catalog = await getOrFetchCatalog();
    let found = catalog.providers.find(
      (p) => p.id.toLowerCase() === target || p.slug.toLowerCase() === target
    );

    if (!found) {
      catalogCache = null;
      catalog = await getOrFetchCatalog();
      found = catalog.providers.find(
        (p) => p.id.toLowerCase() === target || p.slug.toLowerCase() === target
      );
    }

    return found || null;
  },

  // --- Real-time Sync Event Invalidation (Event-Driven CQRS Invalidation & Orphan Cascade) ---
  async syncProduct(productId: string, _payload?: any, eventType?: string): Promise<void> {
    logger.info(`[Marketplace Sync] Invalidating catalog cache due to product event (${eventType || 'ProductUpdated'}) for: ${productId}`);
    catalogCache = null;

    const normalizedType = String(eventType || '').toLowerCase();
    if (normalizedType === 'productdeleted' || normalizedType === 'product:deleted' || normalizedType === 'product_deleted') {
      try {
        const deleted = await prisma.userCart.deleteMany({
          where: { itemId: productId },
        });
        if (deleted.count > 0) {
          logger.info(`[Marketplace Sync] Cascade cleaned up ${deleted.count} orphaned cart/watchlist items for deleted product: ${productId}`);
        }
      } catch (err) {
        logger.error(err, `[Marketplace Sync] Failed to cascade delete cart items for deleted product: ${productId}`);
      }
    }
  },

  async syncService(serviceId: string, _payload?: any, eventType?: string): Promise<void> {
    logger.info(`[Marketplace Sync] Invalidating catalog cache due to service event (${eventType || 'ServiceUpdated'}) for: ${serviceId}`);
    catalogCache = null;

    const normalizedType = String(eventType || '').toLowerCase();
    if (normalizedType === 'servicedeleted' || normalizedType === 'service:deleted' || normalizedType === 'service_deleted') {
      try {
        const deleted = await prisma.userCart.deleteMany({
          where: { itemId: serviceId },
        });
        if (deleted.count > 0) {
          logger.info(`[Marketplace Sync] Cascade cleaned up ${deleted.count} orphaned cart/watchlist items for deleted service: ${serviceId}`);
        }
      } catch (err) {
        logger.error(err, `[Marketplace Sync] Failed to cascade delete cart items for deleted service: ${serviceId}`);
      }
    }
  },

  async syncShopOrProvider(shopId: string, _payload?: any): Promise<void> {
    logger.info(`[Marketplace Sync] Invaliding catalog cache due to shop/provider event for: ${shopId}`);
    catalogCache = null;
  },

  async syncReview(reviewId: string, _payload?: any): Promise<void> {
    logger.info(`[Marketplace Sync] Invaliding catalog cache due to review event for: ${reviewId}`);
    catalogCache = null;
  },

  // --- Full Rebuild (Invalidates cache & returns fresh live counts from Seller backend) ---
  async rebuildAllMarketplace(): Promise<{ shops: number; providers: number; products: number; services: number }> {
    catalogCache = null;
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
