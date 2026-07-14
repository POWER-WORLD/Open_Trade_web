import mongoose, { type Connection } from 'mongoose';
import { Pool } from 'pg';

import { env } from '../../config/env';
import { urlsConfig } from '../../config/urls.config';
import { authConfig } from '../../config/auth.config';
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

// --- Dynamic Review / Rating Aggregation Helper ---
async function getReviewsSummary(entityType: string, entityId: string): Promise<{ averageRating: number; totalReviews: number }> {
  try {
    const db = mongoose.connection.db;
    if (!db) {
      return { averageRating: 0, totalReviews: 0 };
    }
    const aggregationResult = await db.collection('reviews_&_ratings').aggregate([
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
  async syncProduct(productId: string, payload?: { productDoc: any; inventoryDoc: any; shopDoc: any }): Promise<void> {
    const now = new Date();
    try {
      const productDoc = payload?.productDoc;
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

      const inventoryDoc = payload?.inventoryDoc;
      const shopDoc = payload?.shopDoc;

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
        { upsert: true, returnDocument: 'after' }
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

  async syncService(serviceId: string, payload?: { serviceDoc: any; policyDoc: any; providerDoc: any }): Promise<void> {
    const now = new Date();
    try {
      const serviceDoc = payload?.serviceDoc;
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

      const policyDoc = payload?.policyDoc;
      const providerDoc = payload?.providerDoc;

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
        { upsert: true, returnDocument: 'after' }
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

  async syncShopOrProvider(shopId: string, payload?: { shopDoc: any; sellerUser: any; productsCount?: number; servicesCount?: number }): Promise<void> {
    const now = new Date();
    try {
      const shopDoc = payload?.shopDoc;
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

      const sellerUser = payload?.sellerUser;

      const normalizedSpaceType = shopDoc.spaceType ? String(shopDoc.spaceType).toLowerCase() : '';
      const isGoods = normalizedSpaceType === 'goods' || normalizedSpaceType === 'hybrid' || normalizedSpaceType === 'hybrid_seller';
      const isServices = normalizedSpaceType === 'service' || normalizedSpaceType === 'services' || normalizedSpaceType === 'hybrid' || normalizedSpaceType === 'hybrid_seller';

      if (isGoods) {
        const productsCount = payload?.productsCount !== undefined
          ? payload.productsCount
          : await MarketplaceProductModel.countDocuments({ shopId, isValid: true });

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
          { upsert: true, returnDocument: 'after' }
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
        const servicesCount = payload?.servicesCount !== undefined
          ? payload.servicesCount
          : await MarketplaceServiceModel.countDocuments({ providerId: shopId, isValid: true });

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
          { upsert: true, returnDocument: 'after' }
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

  async syncReview(reviewId: string, payload?: { reviewDoc: any }): Promise<void> {
    const now = new Date();
    try {
      const reviewDoc = payload?.reviewDoc;
      const ReviewModel = mongoose.models.ReviewsRatings || mongoose.model('ReviewsRatings');

      if (!reviewDoc) {
        await ReviewModel.deleteOne({ review_id: reviewId });
        await MarketplaceSyncLogModel.create({
          entityId: reviewId,
          entityType: 'review',
          action: 'delete',
          status: 'success',
          timestamp: now
        });
        return;
      }

      if (reviewDoc.status === 'deleted') {
        await ReviewModel.deleteOne({ review_id: reviewId });
        await MarketplaceSyncLogModel.create({
          entityId: reviewId,
          entityType: 'review',
          action: 'delete',
          status: 'success',
          timestamp: now
        });
        return;
      }

      await ReviewModel.findOneAndUpdate(
        { review_id: reviewId },
        { $set: reviewDoc },
        { upsert: true, returnDocument: 'after' }
      );

      await MarketplaceSyncLogModel.create({
        entityId: reviewId,
        entityType: 'review',
        action: 'update',
        status: 'success',
        timestamp: now
      });

    } catch (error: any) {
      logger.error(error, `Failed to sync review ${reviewId}`);
      await MarketplaceSyncLogModel.create({
        entityId: reviewId,
        entityType: 'review',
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
      logger.info('Starting full marketplace read model rebuild...');

      const exportUrl = `${urlsConfig.backend.seller.replace(/\/+$/, '')}/api/internal/marketplace/export`;
      const expectedKey = authConfig.internalServiceKeys.seller;

      const response = await fetch(exportUrl, {
        method: 'GET',
        headers: {
          'x-internal-service-key': expectedKey
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to export catalog from seller backend: ${response.status} ${errorText}`);
      }

      const resBody = await response.json() as any;
      if (resBody.status !== 'success' || !resBody.data) {
        throw new Error(`Export response format is invalid: ${JSON.stringify(resBody)}`);
      }

      const { shops, products, inventories, services, policies, users } = resBody.data;

      // 1. Rebuild Shops & Providers
      for (const shop of shops) {
        if (shop.shopId) {
          const sellerUser = users.find((u: any) => u.seller_id === shop.sellerId) || null;
          const productsCount = products.filter((p: any) => p.shopId === shop.shopId && p.status === 'active').length;
          const servicesCount = services.filter((s: any) => s.shopId === shop.shopId && s.status === 'active').length;

          await this.syncShopOrProvider(shop.shopId, {
            shopDoc: shop,
            sellerUser,
            productsCount,
            servicesCount
          });
        }
      }

      // 2. Rebuild Products
      for (const prod of products) {
        if (prod.product_id) {
          const inventoryDoc = inventories.find((i: any) => i.productId === prod.product_id) || null;
          const shopDoc = shops.find((s: any) => s.shopId === prod.shopId) || null;

          await this.syncProduct(prod.product_id, {
            productDoc: prod,
            inventoryDoc,
            shopDoc
          });
        }
      }

      // 3. Rebuild Services
      for (const serv of services) {
        if (serv.service_id) {
          const policyDoc = policies.find((p: any) => p.serviceId === serv.service_id) || null;
          const providerDoc = shops.find((s: any) => s.shopId === serv.shopId) || null;

          await this.syncService(serv.service_id, {
            serviceDoc: serv,
            policyDoc,
            providerDoc
          });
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
