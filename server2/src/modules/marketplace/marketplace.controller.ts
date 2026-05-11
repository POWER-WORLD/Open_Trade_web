import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import { buyerService } from '../buyer/buyer.service';
import {
  addCartItemSchema,
  addWishlistItemSchema,
  createOrderSchema,
} from '../buyer/buyer.schema';
import { marketplaceService } from './marketplace.service';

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
