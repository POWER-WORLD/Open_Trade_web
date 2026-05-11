import { Router } from 'express';

import { requireAuth } from '../../middlewares/auth.middleware';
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
} from './marketplace.controller';

export const marketplaceRouter = Router();

marketplaceRouter.get('/shops', getShopsController);
marketplaceRouter.get('/products', getProductsController);
marketplaceRouter.get('/products/:id', getProductByIdController);
marketplaceRouter.get('/services', getServicesController);
marketplaceRouter.get('/providers', getProvidersController);

marketplaceRouter.get('/profile', requireAuth, getProfileAliasController);
marketplaceRouter.post('/cart', requireAuth, addCartAliasController);
marketplaceRouter.post('/wishlist', requireAuth, addWishlistAliasController);
marketplaceRouter.post('/orders', requireAuth, createOrderAliasController);
