import mongoose, { type Connection } from 'mongoose';
import { Pool } from 'pg';

import { env } from '../../config/env';
import { AppError } from '../../utils/appError';
import { logger } from '../../config/logger';
import {
  MarketplaceProductModel,
  MarketplaceServiceModel,
  MarketplaceShopModel,
  MarketplaceProviderModel,
  MarketplaceSyncLogModel
} from './marketplace.model';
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

let sellerPgPool: Pool | null = null;
let sellerMongoConnectionPromise: Promise<Connection> | null = null;

function ensureSellerPgPool(): Pool {
  if (sellerPgPool) {
    return sellerPgPool;
  }
  if (!env.sellerPostgresDatabaseUrl) {
    throw new AppError(503, 'Seller PostgreSQL is not configured.');
  }
  sellerPgPool = new Pool({
    connectionString: env.sellerPostgresDatabaseUrl,
    ssl: { rejectUnauthorized: false },
    max: 8,
    idleTimeoutMillis: 30_000,
  });
  return sellerPgPool;
}

async function ensureSellerMongoConnection(): Promise<Connection> {
  if (sellerMongoConnectionPromise) {
    return sellerMongoConnectionPromise;
  }
  if (!env.sellerMongoDatabaseUrl) {
    throw new AppError(503, 'Seller MongoDB is not configured.');
  }
  const connection = mongoose.createConnection(env.sellerMongoDatabaseUrl, {
    dbName: env.sellerMongoDatabaseName,
    autoIndex: false,
  });
  sellerMongoConnectionPromise = connection.asPromise();
  return sellerMongoConnectionPromise;
}

// --- Dynamic Review / Rating Aggregation Helper ---
async function getReviewsSummary(entityType: string, entityId: string): Promise<{ averageRating: number; totalReviews: number }> {
  try {
    const sellerConnection = await ensureSellerMongoConnection();
    const db = sellerConnection.db;
    if (!db) {
      return { averageRating: 0, totalReviews: 0 };
    }
    const reviews = await db.collection('reviews_&_ratings').find({
      targetType: entityType,
      targetId: entityId,
      status: 'published'
    }).project({ rating: 1 }).toArray();

    if (reviews.length === 0) {
      return { averageRating: 0, totalReviews: 0 };
    }

    let sum = 0;
    for (const r of reviews) {
      sum += Number(r.rating) || 0;
    }
    return {
      averageRating: Number((sum / reviews.length).toFixed(2)),
      totalReviews: reviews.length
    };
  } catch (error: any) {
    logger.error(error, `Failed to aggregate reviews for ${entityType} ${entityId}`);
    return { averageRating: 0, totalReviews: 0 };
  }
}

// --- Marketplace Service Interface ---
export const marketplaceService = {
  // --- Buyer Queries ---
  async getShops(): Promise<ShopData[]> {
    return MarketplaceShopModel.find({ status: 'published', isValid: true }).lean() as any;
  },

  async getProducts(): Promise<ProductData[]> {
    return MarketplaceProductModel.find({ status: 'published', isValid: true }).lean() as any;
  },

  async getProductById(idOrSlug: string): Promise<ProductData | null> {
    const target = idOrSlug.trim();
    if (!target) return null;

    return MarketplaceProductModel.findOne({
      $or: [
        { id: target },
        { slug: { $regex: new RegExp(`^${target}$`, 'i') } }
      ],
      status: 'published',
      isValid: true
    }).lean() as any;
  },

  async getServices(): Promise<ServiceData[]> {
    return MarketplaceServiceModel.find({ status: 'published', isValid: true }).lean() as any;
  },

  async getServiceById(idOrSlug: string): Promise<ServiceData | null> {
    const target = idOrSlug.trim();
    if (!target) return null;

    return MarketplaceServiceModel.findOne({
      $or: [
        { id: target },
        { slug: { $regex: new RegExp(`^${target}$`, 'i') } }
      ],
      status: 'published',
      isValid: true
    }).lean() as any;
  },

  async getProviders(): Promise<ServiceProviderData[]> {
    return MarketplaceProviderModel.find({ status: 'published', isValid: true }).lean() as any;
  },

  async getProviderById(idOrSlug: string): Promise<ServiceProviderData | null> {
    const target = idOrSlug.trim();
    if (!target) return null;

    return MarketplaceProviderModel.findOne({
      $or: [
        { id: target },
        { slug: { $regex: new RegExp(`^${target}$`, 'i') } }
      ],
      status: 'published',
      isValid: true
    }).lean() as any;
  },

  // --- Real-time Sync Event Receivers ---
  async syncProduct(productId: string): Promise<void> {
    const now = new Date();
    try {
      const sellerConnection = await ensureSellerMongoConnection();
      const db = sellerConnection.db;
      if (!db) throw new Error('Seller MongoDB is not available.');

      const productDoc = await db.collection('products').findOne({ product_id: productId });
      if (!productDoc) {
        await MarketplaceProductModel.deleteOne({ id: productId });
        await MarketplaceSyncLogModel.create({
          entityId: productId,
          entityType: 'product',
          action: 'delete',
          status: 'success',
          timestamp: now
        });
        return;
      }

      if (productDoc.status === 'archived' || productDoc.status === 'deleted') {
        await MarketplaceProductModel.deleteOne({ id: productId });
        await MarketplaceSyncLogModel.create({
          entityId: productId,
          entityType: 'product',
          action: 'delete',
          status: 'success',
          timestamp: now
        });
        return;
      }

      const inventoryDoc = await db.collection('price_inventory_management').findOne({ productId });
      const shopDoc = await db.collection('sellershops').findOne({ shopId: productDoc.shopId });

      const reviewsSummary = await getReviewsSummary('product', productId);

      const { dto, isValid, errors } = mapProductToMarketplace(productDoc, inventoryDoc, shopDoc, reviewsSummary);

      await MarketplaceProductModel.findOneAndUpdate(
        { id: productId },
        {
          $set: {
            ...dto,
            isValid,
            validationErrors: errors,
            syncStatus: isValid ? 'synced' : 'failed',
            lastSyncedAt: now
          }
        },
        { upsert: true, new: true }
      );

      const logPayload: any = {
        entityId: productId,
        entityType: 'product',
        action: 'update',
        status: isValid ? 'success' : 'failed',
        timestamp: now
      };
      if (!isValid) {
        logPayload.errorDetails = errors.join('; ');
      }
      await MarketplaceSyncLogModel.create(logPayload);

    } catch (error: any) {
      logger.error(error, `Failed to sync product ${productId}`);
      await MarketplaceSyncLogModel.create({
        entityId: productId,
        entityType: 'product',
        action: 'update',
        status: 'failed',
        errorDetails: error.message || String(error),
        timestamp: now
      });
      throw error;
    }
  },

  async syncService(serviceId: string): Promise<void> {
    const now = new Date();
    try {
      const sellerConnection = await ensureSellerMongoConnection();
      const db = sellerConnection.db;
      if (!db) throw new Error('Seller MongoDB is not available.');

      const serviceDoc = await db.collection('services').findOne({ service_id: serviceId });
      if (!serviceDoc) {
        await MarketplaceServiceModel.deleteOne({ id: serviceId });
        await MarketplaceSyncLogModel.create({
          entityId: serviceId,
          entityType: 'service',
          action: 'delete',
          status: 'success',
          timestamp: now
        });
        return;
      }

      if (serviceDoc.status === 'archived' || serviceDoc.status === 'deleted') {
        await MarketplaceServiceModel.deleteOne({ id: serviceId });
        await MarketplaceSyncLogModel.create({
          entityId: serviceId,
          entityType: 'service',
          action: 'delete',
          status: 'success',
          timestamp: now
        });
        return;
      }

      const policyDoc = await db.collection('price_policies_management').findOne({ serviceId });
      const providerDoc = await db.collection('sellershops').findOne({ shopId: serviceDoc.shopId });

      const reviewsSummary = await getReviewsSummary('service', serviceId);

      const { dto, isValid, errors } = mapServiceToMarketplace(serviceDoc, policyDoc, providerDoc, reviewsSummary);

      await MarketplaceServiceModel.findOneAndUpdate(
        { id: serviceId },
        {
          $set: {
            ...dto,
            isValid,
            validationErrors: errors,
            syncStatus: isValid ? 'synced' : 'failed',
            lastSyncedAt: now
          }
        },
        { upsert: true, new: true }
      );

      const logPayload: any = {
        entityId: serviceId,
        entityType: 'service',
        action: 'update',
        status: isValid ? 'success' : 'failed',
        timestamp: now
      };
      if (!isValid) {
        logPayload.errorDetails = errors.join('; ');
      }
      await MarketplaceSyncLogModel.create(logPayload);

    } catch (error: any) {
      logger.error(error, `Failed to sync service ${serviceId}`);
      await MarketplaceSyncLogModel.create({
        entityId: serviceId,
        entityType: 'service',
        action: 'update',
        status: 'failed',
        errorDetails: error.message || String(error),
        timestamp: now
      });
      throw error;
    }
  },

  async syncShopOrProvider(shopId: string): Promise<void> {
    const now = new Date();
    try {
      const sellerConnection = await ensureSellerMongoConnection();
      const db = sellerConnection.db;
      if (!db) throw new Error('Seller MongoDB is not available.');

      const shopDoc = await db.collection('sellershops').findOne({ shopId });
      if (!shopDoc) {
        await MarketplaceShopModel.deleteOne({ id: shopId });
        await MarketplaceProviderModel.deleteOne({ id: shopId });
        await MarketplaceSyncLogModel.create({
          entityId: shopId,
          entityType: 'shop',
          action: 'delete',
          status: 'success',
          timestamp: now
        });
        return;
      }

      if (shopDoc.status === 'archived' || shopDoc.status === 'deleted') {
        await MarketplaceShopModel.deleteOne({ id: shopId });
        await MarketplaceProviderModel.deleteOne({ id: shopId });
        await MarketplaceSyncLogModel.create({
          entityId: shopId,
          entityType: 'shop',
          action: 'delete',
          status: 'success',
          timestamp: now
        });
        return;
      }

      const pool = ensureSellerPgPool();
      const userResult = await pool.query('SELECT * FROM public.seller_users WHERE seller_id = $1 LIMIT 1', [shopDoc.sellerId]);
      const sellerUser = userResult.rows[0] || null;

      const normalizedSpaceType = shopDoc.spaceType ? String(shopDoc.spaceType).toLowerCase() : '';
      const isGoods = normalizedSpaceType === 'goods' || normalizedSpaceType === 'hybrid' || normalizedSpaceType === 'hybrid_seller';
      const isServices = normalizedSpaceType === 'service' || normalizedSpaceType === 'services' || normalizedSpaceType === 'hybrid' || normalizedSpaceType === 'hybrid_seller';

      if (isGoods) {
        const productsCount = await db.collection('products').countDocuments({ shopId, status: 'active' });
        const reviewsSummary = await getReviewsSummary('shop', shopId);
        const { dto, isValid, errors } = mapShopToMarketplace(shopDoc, sellerUser, productsCount, reviewsSummary);

        await MarketplaceShopModel.findOneAndUpdate(
          { id: shopId },
          {
            $set: {
              ...dto,
              isValid,
              validationErrors: errors,
              syncStatus: isValid ? 'synced' : 'failed',
              lastSyncedAt: now
            }
          },
          { upsert: true, new: true }
        );

        const logPayload: any = {
          entityId: shopId,
          entityType: 'shop',
          action: 'update',
          status: isValid ? 'success' : 'failed',
          timestamp: now
        };
        if (!isValid) {
          logPayload.errorDetails = errors.join('; ');
        }
        await MarketplaceSyncLogModel.create(logPayload);
      } else {
        await MarketplaceShopModel.deleteOne({ id: shopId });
      }

      if (isServices) {
        const servicesCount = await db.collection('services').countDocuments({ shopId, status: 'active' });
        const reviewsSummary = await getReviewsSummary('provider', shopId);
        const { dto, isValid, errors } = mapProviderToMarketplace(shopDoc, sellerUser, servicesCount, reviewsSummary);

        await MarketplaceProviderModel.findOneAndUpdate(
          { id: shopId },
          {
            $set: {
              ...dto,
              isValid,
              validationErrors: errors,
              syncStatus: isValid ? 'synced' : 'failed',
              lastSyncedAt: now
            }
          },
          { upsert: true, new: true }
        );

        const logPayload: any = {
          entityId: shopId,
          entityType: 'provider',
          action: 'update',
          status: isValid ? 'success' : 'failed',
          timestamp: now
        };
        if (!isValid) {
          logPayload.errorDetails = errors.join('; ');
        }
        await MarketplaceSyncLogModel.create(logPayload);
      } else {
        await MarketplaceProviderModel.deleteOne({ id: shopId });
      }

    } catch (error: any) {
      logger.error(error, `Failed to sync shop/provider ${shopId}`);
      await MarketplaceSyncLogModel.create({
        entityId: shopId,
        entityType: 'shop',
        action: 'update',
        status: 'failed',
        errorDetails: error.message || String(error),
        timestamp: now
      });
      throw error;
    }
  },

  // --- Full Rebuild ---
  async rebuildAllMarketplace(): Promise<{ shops: number; providers: number; products: number; services: number }> {
    const now = new Date();
    try {
      const sellerConnection = await ensureSellerMongoConnection();
      const db = sellerConnection.db;
      if (!db) throw new Error('Seller MongoDB is not available.');

      logger.info('Starting full marketplace read model rebuild...');

      // 1. Rebuild Shops & Providers
      const rawShops = await db.collection('sellershops').find({}).toArray();
      for (const shop of rawShops) {
        if (shop.shopId) {
          await this.syncShopOrProvider(shop.shopId);
        }
      }

      // 2. Rebuild Products
      const rawProducts = await db.collection('products').find({}).toArray();
      for (const prod of rawProducts) {
        if (prod.product_id) {
          await this.syncProduct(prod.product_id);
        }
      }

      // 3. Rebuild Services
      const rawServices = await db.collection('services').find({}).toArray();
      for (const serv of rawServices) {
        if (serv.service_id) {
          await this.syncService(serv.service_id);
        }
      }

      const counts = {
        shops: await MarketplaceShopModel.countDocuments({}),
        providers: await MarketplaceProviderModel.countDocuments({}),
        products: await MarketplaceProductModel.countDocuments({}),
        services: await MarketplaceServiceModel.countDocuments({})
      };

      logger.info(`Marketplace read model rebuild complete: ${JSON.stringify(counts)}`);

      await MarketplaceSyncLogModel.create({
        entityId: 'ALL',
        entityType: 'shop',
        action: 'rebuild',
        status: 'success',
        timestamp: now
      });

      return counts;
    } catch (error: any) {
      logger.error(error, 'Failed to rebuild marketplace read models');
      await MarketplaceSyncLogModel.create({
        entityId: 'ALL',
        entityType: 'shop',
        action: 'rebuild',
        status: 'failed',
        errorDetails: error.message || String(error),
        timestamp: now
      });
      throw error;
    }
  },

  // --- Admin Query for Monitoring ---
  async getAdminMarketplaceItems(filters: { entityType?: string; isValid?: boolean; syncStatus?: string }) {
    const query: any = {};
    if (filters.isValid !== undefined) query.isValid = filters.isValid;
    if (filters.syncStatus) query.syncStatus = filters.syncStatus;

    const type = filters.entityType || 'product';

    if (type === 'product') {
      return MarketplaceProductModel.find(query).sort({ updatedAt: -1 }).lean();
    } else if (type === 'service') {
      return MarketplaceServiceModel.find(query).sort({ updatedAt: -1 }).lean();
    } else if (type === 'shop') {
      return MarketplaceShopModel.find(query).sort({ updatedAt: -1 }).lean();
    } else {
      return MarketplaceProviderModel.find(query).sort({ updatedAt: -1 }).lean();
    }
  }
};
