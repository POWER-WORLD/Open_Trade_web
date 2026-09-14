import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import { prisma } from '../../config/db';
import { buyerService } from '../buyer/buyer.service';
import {
  addCartItemSchema,
  addWishlistItemSchema,
  createOrderSchema,
} from '../buyer/buyer.schema';
import { marketplaceService } from './marketplace.service';
import { logger } from '../../config/logger';

function requireBuyerId(req: Request): string {
  const buyerId = req.auth?.buyerId;

  if (!buyerId) {
    throw new AppError(401, 'Authorization required.');
  }

  return buyerId;
}

export async function getShopsController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const shops = await marketplaceService.getShops();
    sendSuccess(res, 200, 'Shops fetched successfully.', { items: shops, total_items: shops.length });
  } catch (error) {
    next(error);
  }
}

export async function getShopByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const shopId = typeof req.params.id === 'string' ? req.params.id : '';

    if (!shopId) {
      throw new AppError(400, 'Shop id is required.');
    }

    const shop = await marketplaceService.getShopById(shopId);

    if (!shop) {
      throw new AppError(404, 'Shop not found.');
    }

    sendSuccess(res, 200, 'Shop fetched successfully.', { shop });
  } catch (error) {
    next(error);
  }
}

export async function getProductsController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const products = await marketplaceService.getProducts();
    sendSuccess(res, 200, 'Products fetched successfully.', { items: products, total_items: products.length });
  } catch (error) {
    next(error);
  }
}

export async function getProductByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const productId = typeof req.params.id === 'string' ? req.params.id : '';

    if (!productId) {
      throw new AppError(400, 'Product id is required.');
    }

    const product = await marketplaceService.getProductById(productId);

    if (!product) {
      throw new AppError(404, 'Product not found.');
    }

    sendSuccess(res, 200, 'Product fetched successfully.', { product });
  } catch (error) {
    next(error);
  }
}

export async function getServicesController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const services = await marketplaceService.getServices();
    sendSuccess(res, 200, 'Services fetched successfully.', { items: services, total_items: services.length });
  } catch (error) {
    next(error);
  }
}

export async function getServiceByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const serviceId = typeof req.params.id === 'string' ? req.params.id : '';

    if (!serviceId) {
      throw new AppError(400, 'Service id is required.');
    }

    const service = await marketplaceService.getServiceById(serviceId);

    if (!service) {
      throw new AppError(404, 'Service not found.');
    }

    sendSuccess(res, 200, 'Service fetched successfully.', { service });
  } catch (error) {
    next(error);
  }
}

export async function getProvidersController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const providers = await marketplaceService.getProviders();
    sendSuccess(res, 200, 'Providers fetched successfully.', { items: providers, total_items: providers.length });
  } catch (error) {
    next(error);
  }
}

export async function getProviderByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const providerId = typeof req.params.id === 'string' ? req.params.id : '';

    if (!providerId) {
      throw new AppError(400, 'Provider id is required.');
    }

    const provider = await marketplaceService.getProviderById(providerId);

    if (!provider) {
      throw new AppError(404, 'Provider not found.');
    }

    sendSuccess(res, 200, 'Provider fetched successfully.', { provider });
  } catch (error) {
    next(error);
  }
}

// --- Real-time Sync Controller ---
export async function syncEventController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { eventType: rawEventType, entityId: rawEntityId, payload } = req.body;
    if (!rawEventType || !rawEntityId) {
      throw new AppError(400, 'eventType and entityId are required.');
    }

    // Defensive entity ID resolution (handles strings or legacy { productId } objects)
    const entityId = typeof rawEntityId === 'string'
      ? rawEntityId.trim()
      : String(rawEntityId.productId || rawEntityId.serviceId || rawEntityId.shopId || rawEntityId.id || '').trim();

    if (!entityId) {
      throw new AppError(400, 'Invalid entityId provided.');
    }

    // Normalize eventType: e.g. "product:updated" -> "ProductUpdated", "product_deleted" -> "ProductDeleted"
    const eventType = String(rawEventType)
      .replace(/[:_ -]+([a-zA-Z0-9])/g, (_, g) => g.toUpperCase())
      .replace(/^[a-z]/, (g) => g.toUpperCase());

    logger.info(`Received sync event ${eventType} (raw: ${rawEventType}) for entity ${entityId}`);

    switch (eventType) {
      case 'ProductCreated':
      case 'ProductUpdated':
      case 'ProductDeleted':
        await marketplaceService.syncProduct(entityId, payload, eventType);
        break;
      case 'ServiceCreated':
      case 'ServiceUpdated':
      case 'ServiceDeleted':
        await marketplaceService.syncService(entityId, payload, eventType);
        break;
      case 'ShopUpdated':
      case 'ProviderUpdated':
        await marketplaceService.syncShopOrProvider(entityId, payload);
        break;
      case 'ReviewCreated':
      case 'ReviewUpdated':
      case 'ReviewDeleted':
      case 'ReviewResponseUpdated':
      case 'ReviewStatusUpdated':
        await marketplaceService.syncReview(entityId, payload);
        break;
      default:
        logger.warn(`Unknown sync event type: ${eventType} (raw: ${rawEventType})`);
        throw new AppError(400, `Unknown sync event type: ${rawEventType}`);
    }

    sendSuccess(res, 200, 'Sync event processed successfully.', {});
  } catch (error) {
    next(error);
  }
}

// --- Rebuild Controller ---
export async function triggerRebuildController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    logger.info('Triggering full marketplace read model rebuild...');
    const counts = await marketplaceService.rebuildAllMarketplace();
    sendSuccess(res, 200, 'Marketplace rebuild completed successfully.', counts);
  } catch (error) {
    next(error);
  }
}

// --- Admin Monitoring Controller ---
export async function getAdminMarketplaceItemsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const entityType = typeof req.query.entityType === 'string' ? req.query.entityType : 'product';
    const isValid = req.query.isValid !== undefined ? req.query.isValid === 'true' : undefined;
    const syncStatus = typeof req.query.syncStatus === 'string' ? req.query.syncStatus : undefined;

    const queryFilters: { entityType?: string; isValid?: boolean; syncStatus?: string } = {};
    if (entityType !== undefined) queryFilters.entityType = entityType;
    if (isValid !== undefined) queryFilters.isValid = isValid;
    if (syncStatus !== undefined) queryFilters.syncStatus = syncStatus;

    const items = await marketplaceService.getAdminMarketplaceItems(queryFilters);

    sendSuccess(res, 200, 'Admin marketplace items fetched.', { items, total: items.length });
  } catch (error) {
    next(error);
  }
}

// --- Existing Aliases ---
export async function getProfileAliasController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const profile = await buyerService.getProfile(requireBuyerId(req));
    sendSuccess(res, 200, 'Profile fetched successfully.', { profile });
  } catch (error) {
    next(error);
  }
}

export async function addCartAliasController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = addCartItemSchema.parse(req.body);
    const item = await buyerService.addCartItem(requireBuyerId(req), payload);
    sendSuccess(res, 201, 'Item added to cart.', { item });
  } catch (error) {
    next(error);
  }
}

export async function addWishlistAliasController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = addWishlistItemSchema.parse(req.body);
    const item = await buyerService.addWishlistItem(requireBuyerId(req), payload);
    sendSuccess(res, 201, 'Item added to wishlist.', { item });
  } catch (error) {
    next(error);
  }
}

export async function createOrderAliasController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = createOrderSchema.parse(req.body);
    const order = await buyerService.createOrder(requireBuyerId(req), payload);
    sendSuccess(res, 201, 'Order created successfully.', { order });
  } catch (error) {
    next(error);
  }
}

export async function getCmsPagesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const pages = await prisma.cmsPage.findMany({
      orderBy: { key: 'asc' },
    });
    sendSuccess(res, 200, 'CMS pages fetched successfully.', { items: pages });
  } catch (error) {
    next(error);
  }
}

export async function getCmsPageController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const key = typeof req.params.key === 'string' ? req.params.key : '';
    const page = await prisma.cmsPage.findUnique({
      where: { key },
    });
    if (!page) {
      throw new AppError(404, 'CMS page not found.');
    }
    sendSuccess(res, 200, 'CMS page fetched successfully.', { page });
  } catch (error) {
    next(error);
  }
}
