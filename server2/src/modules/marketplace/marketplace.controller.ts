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
import { requireBuyerId } from '../../middlewares/auth.middleware';
import { marketplaceService } from './marketplace.service';
import { parseTaxonomyQueryParam, type CatalogQueryParams } from './marketplace.helpers';
import { logger } from '../../config/logger';

function parseOptionalPositiveInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function parseOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function extractCatalogQuery(req: Request): { params: CatalogQueryParams; isStructuredQuery: boolean } {
  const page = parseOptionalPositiveInt(req.query.page);
  const limit = parseOptionalPositiveInt(req.query.limit);
  const q = parseOptionalString(req.query.q ?? req.query.search);
  const categories = parseTaxonomyQueryParam(req.query.categories);
  const subcategories = parseTaxonomyQueryParam(req.query.subcategories);
  const shop = parseOptionalString(req.query.shop ?? req.query.shop_id);
  const provider = parseOptionalString(req.query.provider ?? req.query.provider_id);
  const sort = parseOptionalString(req.query.sort);
  const compactRaw = parseOptionalString(req.query.compact);
  const compact = compactRaw === '1' || compactRaw?.toLowerCase() === 'true';

  const isStructuredQuery = Boolean(
    page !== undefined ||
      limit !== undefined ||
      compact ||
      q ||
      categories.length > 0 ||
      subcategories.length > 0 ||
      shop ||
      provider ||
      sort,
  );

  return {
    params: {
      page,
      limit,
      q,
      categories: categories.length > 0 ? categories : undefined,
      subcategories: subcategories.length > 0 ? subcategories : undefined,
      shop,
      provider,
      sort,
      compact,
    },
    isStructuredQuery,
  };
}

export async function getShopsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { params, isStructuredQuery } = extractCatalogQuery(req);
    res.setHeader('Cache-Control', 'no-store');
    if (isStructuredQuery) {
      const result = await marketplaceService.queryShops(params);
      sendSuccess(res, 200, 'Shops fetched successfully.', result);
      return;
    }

    const shops = await marketplaceService.getShops();
    sendSuccess(res, 200, 'Shops fetched successfully.', {
      items: shops,
      shops,
      total_items: shops.length,
      total_shops: shops.length,
      total: shops.length,
      count: shops.length,
    });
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
    const shop_id = typeof req.params.id === 'string' ? req.params.id : '';

    if (!shop_id) {
      throw new AppError(400, 'Shop id is required.');
    }

    const shop = await marketplaceService.getShopById(shop_id);

    if (!shop) {
      throw new AppError(404, 'Shop not found.');
    }

    sendSuccess(res, 200, 'Shop fetched successfully.', { shop });
  } catch (error) {
    next(error);
  }
}

export async function getProductsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { params, isStructuredQuery } = extractCatalogQuery(req);
    res.setHeader('Cache-Control', 'no-store');
    if (isStructuredQuery) {
      const result = await marketplaceService.queryProducts(params);
      sendSuccess(res, 200, 'Products fetched successfully.', result);
      return;
    }

    const products = await marketplaceService.getProducts();
    sendSuccess(res, 200, 'Products fetched successfully.', {
      items: products,
      products,
      total_items: products.length,
      total_products: products.length,
      total: products.length,
      count: products.length,
    });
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
    const product_id = typeof req.params.id === 'string' ? req.params.id : '';

    if (!product_id) {
      throw new AppError(400, 'Product id is required.');
    }

    const product = await marketplaceService.getProductById(product_id);

    if (!product) {
      throw new AppError(404, 'Product not found.');
    }

    sendSuccess(res, 200, 'Product fetched successfully.', { product });
  } catch (error) {
    next(error);
  }
}

export async function getServicesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { params, isStructuredQuery } = extractCatalogQuery(req);
    res.setHeader('Cache-Control', 'no-store');
    if (isStructuredQuery) {
      const result = await marketplaceService.queryServices(params);
      sendSuccess(res, 200, 'Services fetched successfully.', result);
      return;
    }

    const services = await marketplaceService.getServices();
    sendSuccess(res, 200, 'Services fetched successfully.', {
      items: services,
      services,
      total_items: services.length,
      total_services: services.length,
      total: services.length,
      count: services.length,
    });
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
    const service_id = typeof req.params.id === 'string' ? req.params.id : '';
    res.setHeader('Cache-Control', 'no-store');

    if (!service_id) {
      throw new AppError(400, 'Service id is required.');
    }

    const service = await marketplaceService.getServiceById(service_id);

    if (!service) {
      throw new AppError(404, 'Service not found.');
    }

    sendSuccess(res, 200, 'Service fetched successfully.', { service });
  } catch (error) {
    next(error);
  }
}

export async function getProvidersController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { params, isStructuredQuery } = extractCatalogQuery(req);
    res.setHeader('Cache-Control', 'no-store');
    if (isStructuredQuery) {
      const result = await marketplaceService.queryProviders(params);
      sendSuccess(res, 200, 'Providers fetched successfully.', result);
      return;
    }

    const providers = await marketplaceService.getProviders();
    sendSuccess(res, 200, 'Providers fetched successfully.', {
      items: providers,
      providers,
      total_items: providers.length,
      total_providers: providers.length,
      total: providers.length,
      count: providers.length,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCategoriesController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const categoriesData = await marketplaceService.getCategories();
    sendSuccess(res, 200, 'Categories fetched successfully.', categoriesData);
  } catch (error) {
    next(error);
  }
}

export async function getPlatformMetricsController(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const platformMetrics = await marketplaceService.getPlatformMetrics();
    sendSuccess(res, 200, 'Platform metrics fetched successfully.', platformMetrics);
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
    const provider_id = typeof req.params.id === 'string' ? req.params.id : '';

    if (!provider_id) {
      throw new AppError(400, 'Provider id is required.');
    }

    const provider = await marketplaceService.getProviderById(provider_id);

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
    const rawEventType = req.body.event_type || req.body.eventType;
    const rawEntityId = req.body.entity_id || req.body.entityId;
    const payload = req.body.payload;
    if (!rawEventType || !rawEntityId) {
      throw new AppError(400, 'event_type and entity_id are required.');
    }

    // Entity ID resolution
    const entity_id = typeof rawEntityId === 'string'
      ? rawEntityId.trim()
      : String(rawEntityId.entity_id || rawEntityId.product_id || rawEntityId.service_id || rawEntityId.shop_id || '').trim();

    if (!entity_id) {
      throw new AppError(400, 'Invalid entity_id provided.');
    }

    // Normalize eventType: e.g. "product:updated" -> "ProductUpdated", "product_deleted" -> "ProductDeleted"
    const eventType = String(rawEventType)
      .replace(/[:_ -]+([a-zA-Z0-9])/g, (_, g) => g.toUpperCase())
      .replace(/^[a-z]/, (g) => g.toUpperCase());

    logger.info(`Received sync event ${eventType} (raw: ${rawEventType}) for entity ${entity_id}`);

    switch (eventType) {
      case 'ProductCreated':
      case 'ProductUpdated':
      case 'ProductDeleted':
        await marketplaceService.syncProduct(entity_id, payload, eventType);
        break;
      case 'ServiceCreated':
      case 'ServiceUpdated':
      case 'ServiceDeleted':
        await marketplaceService.syncService(entity_id, payload, eventType);
        break;
      case 'ShopUpdated':
      case 'ProviderUpdated':
        await marketplaceService.syncShopOrProvider(entity_id, payload);
        break;
      case 'ReviewCreated':
      case 'ReviewUpdated':
      case 'ReviewDeleted':
      case 'ReviewResponseUpdated':
      case 'ReviewStatusUpdated':
        await marketplaceService.syncReview(entity_id, payload);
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
