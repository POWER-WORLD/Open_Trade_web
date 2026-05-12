import type { NextFunction, Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';
import { AppError } from '../../utils/appError';
import { buyerService } from './buyer.service';
import {
  addAddressSchema,
  addCartItemSchema,
  addWishlistItemSchema,
  addressParamsSchema,
  changeBuyerPasswordSchema,
  createOrderSchema,
  createBookingSchema,
  removeItemParamsSchema,
  updateAddressSchema,
  updateBuyerProfileSchema,
  updateCartQuantitySchema,
} from './buyer.schema';

function requireBuyerId(req: Request): string {
  const buyerId = req.auth?.buyerId;

  if (!buyerId) {
    throw new AppError(401, 'Authorization required.');
  }

  return buyerId;
}

export async function getBuyerProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const profile = await buyerService.getProfile(requireBuyerId(req));
    sendSuccess(res, 200, 'Buyer profile fetched successfully.', { profile });
  } catch (error) {
    next(error);
  }
}

export async function updateBuyerProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = updateBuyerProfileSchema.parse(req.body);
    const profile = await buyerService.updateProfile(requireBuyerId(req), payload);

    sendSuccess(res, 200, 'Buyer profile updated successfully.', { profile });
  } catch (error) {
    next(error);
  }
}

export async function changeBuyerPasswordController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = changeBuyerPasswordSchema.parse(req.body);
    await buyerService.changePassword(requireBuyerId(req), payload);

    sendSuccess(res, 200, 'Password changed successfully.', { updated: true });
  } catch (error) {
    next(error);
  }
}

export async function getBuyerCartController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cart = await buyerService.getCart(requireBuyerId(req));
    sendSuccess(res, 200, 'Cart fetched successfully.', cart);
  } catch (error) {
    next(error);
  }
}

export async function addBuyerCartItemController(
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

export async function updateBuyerCartItemQuantityController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = removeItemParamsSchema.parse(req.params);
    const payload = updateCartQuantitySchema.parse(req.body);
    const item = await buyerService.updateCartItemQuantity(requireBuyerId(req), params.itemId, payload);

    sendSuccess(res, 200, 'Cart item quantity updated.', { item });
  } catch (error) {
    next(error);
  }
}

export async function removeBuyerCartItemController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = removeItemParamsSchema.parse(req.params);
    await buyerService.removeCartItem(requireBuyerId(req), params.itemId);

    sendSuccess(res, 200, 'Cart item removed.', { item_id: params.itemId });
  } catch (error) {
    next(error);
  }
}

export async function getBuyerWishlistController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const wishlist = await buyerService.getWishlist(requireBuyerId(req));
    sendSuccess(res, 200, 'Wishlist fetched successfully.', wishlist);
  } catch (error) {
    next(error);
  }
}

export async function addBuyerWishlistItemController(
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

export async function removeBuyerWishlistItemController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = removeItemParamsSchema.parse(req.params);
    await buyerService.removeWishlistItem(requireBuyerId(req), params.itemId);

    sendSuccess(res, 200, 'Wishlist item removed.', { item_id: params.itemId });
  } catch (error) {
    next(error);
  }
}

export async function moveBuyerWatchlistItemToCartController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = removeItemParamsSchema.parse(req.params);
    const item = await buyerService.moveWatchlistItemToCart(requireBuyerId(req), params.itemId);

    sendSuccess(res, 200, 'Watchlist item moved to cart.', { item });
  } catch (error) {
    next(error);
  }
}

export async function getBuyerAddressesController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const addresses = await buyerService.getAddresses(requireBuyerId(req));
    sendSuccess(res, 200, 'Addresses fetched successfully.', addresses);
  } catch (error) {
    next(error);
  }
}

export async function addBuyerAddressController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = addAddressSchema.parse(req.body);
    const address = await buyerService.addAddress(requireBuyerId(req), payload);

    sendSuccess(res, 201, 'Address added successfully.', { address });
  } catch (error) {
    next(error);
  }
}

export async function updateBuyerAddressController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = addressParamsSchema.parse(req.params);
    const payload = updateAddressSchema.parse(req.body);
    const address = await buyerService.updateAddress(requireBuyerId(req), params.addressId, payload);

    sendSuccess(res, 200, 'Address updated successfully.', { address });
  } catch (error) {
    next(error);
  }
}

export async function deleteBuyerAddressController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = addressParamsSchema.parse(req.params);
    await buyerService.deleteAddress(requireBuyerId(req), params.addressId);

    sendSuccess(res, 200, 'Address deleted successfully.', { address_id: params.addressId });
  } catch (error) {
    next(error);
  }
}

export async function setDefaultBuyerAddressController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = addressParamsSchema.parse(req.params);
    const address = await buyerService.setDefaultAddress(requireBuyerId(req), params.addressId);

    sendSuccess(res, 200, 'Default address updated successfully.', { address });
  } catch (error) {
    next(error);
  }
}

export async function getBuyerOrdersController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const orders = await buyerService.getOrders(requireBuyerId(req));
    sendSuccess(res, 200, 'Orders fetched successfully.', orders);
  } catch (error) {
    next(error);
  }
}

export async function createBuyerOrderController(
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

export async function getOrderByIdController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { orderId } = req.params;
    if (!orderId) throw new AppError(400, 'Order ID is required.');
    const order = await buyerService.getOrderById(requireBuyerId(req), String(orderId));
    sendSuccess(res, 200, 'Order fetched successfully.', { order });
  } catch (error) {
    next(error);
  }
}

export async function cancelOrderController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { orderId } = req.params;
    if (!orderId) throw new AppError(400, 'Order ID is required.');
    const order = await buyerService.cancelOrder(requireBuyerId(req), String(orderId));
    sendSuccess(res, 200, 'Order cancelled successfully.', { order });
  } catch (error) {
    next(error);
  }
}

export async function getBuyerBookingsController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const bookings = await buyerService.getBookings(requireBuyerId(req));
    sendSuccess(res, 200, 'Bookings fetched successfully.', bookings);
  } catch (error) {
    next(error);
  }
}

export async function createBuyerBookingController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = createBookingSchema.parse(req.body);
    const booking = await buyerService.createBooking(requireBuyerId(req), payload);

    sendSuccess(res, 201, 'Booking created successfully.', { booking });
  } catch (error) {
    next(error);
  }
}