import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { requireAuth } from '../../middlewares/auth.middleware';
import { requireInternalKey } from '../../middlewares/internalAuth.middleware';
import {
  addCartAliasController,
  addWishlistAliasController,
  createOrderAliasController,
  getProductByIdController,
  getProductsController,
  getProfileAliasController,
  getProvidersController,
  getServicesController,
  getShopsController,
  getShopByIdController,
  getServiceByIdController,
  getProviderByIdController,
  syncEventController,
  triggerRebuildController,
  getAdminMarketplaceItemsController,
  getCmsPagesController,
  getCmsPageController,
  getCategoriesController,
  getPlatformMetricsController
} from './marketplace.controller';

const syncEventRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

const adminSyncRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

export const marketplaceRouter = Router();

// --- Buyer Catalog Endpoints ---
marketplaceRouter.get('/cms/pages', getCmsPagesController);
marketplaceRouter.get('/cms/pages/:key', getCmsPageController);
marketplaceRouter.get('/platform-metrics', getPlatformMetricsController);
marketplaceRouter.get('/marketplace/platform-metrics', getPlatformMetricsController);
marketplaceRouter.get('/shops', getShopsController);
marketplaceRouter.get('/shops/:id', getShopByIdController);
marketplaceRouter.get('/products', getProductsController);
marketplaceRouter.get('/products/:id', getProductByIdController);
marketplaceRouter.get('/services', getServicesController);
marketplaceRouter.get('/services/:id', getServiceByIdController);
marketplaceRouter.get('/providers', getProvidersController);
marketplaceRouter.get('/providers/:id', getProviderByIdController);
marketplaceRouter.get('/categories', getCategoriesController);
marketplaceRouter.get('/marketplace/categories', getCategoriesController);

// --- Real-time Sync & Rebuild (Internal/Admin) ---
marketplaceRouter.post('/marketplace/sync/event', syncEventRateLimiter, syncEventController);
marketplaceRouter.post('/marketplace/sync/rebuild', requireInternalKey, adminSyncRateLimiter, triggerRebuildController);
marketplaceRouter.get('/marketplace/admin/items', requireInternalKey, adminSyncRateLimiter, getAdminMarketplaceItemsController);

// --- Buyer Transaction Aliases ---
marketplaceRouter.get('/profile', requireAuth, getProfileAliasController);
marketplaceRouter.post('/cart', requireAuth, addCartAliasController);
marketplaceRouter.post('/wishlist', requireAuth, addWishlistAliasController);
marketplaceRouter.post('/orders', requireAuth, createOrderAliasController);
