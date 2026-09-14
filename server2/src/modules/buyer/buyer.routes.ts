import { Router } from 'express';

import { requireAuth } from '../../middlewares/auth.middleware';
import {
  addBuyerAddressController,
  addBuyerCartItemController,
  changeBuyerPasswordController,
  createBuyerOrderController,
  addBuyerWishlistItemController,
  deleteBuyerAddressController,
  getBuyerAddressesController,
  getBuyerCartController,
  getBuyerOrdersController,
  getOrderByIdController,
  cancelOrderController,
  getBuyerProfileController,
  getBuyerWishlistController,
  moveBuyerWatchlistItemToCartController,
  removeBuyerCartItemController,
  clearUnavailableCartItemsController,
  removeBuyerWishlistItemController,
  setDefaultBuyerAddressController,
  updateBuyerAddressController,
  updateBuyerProfileController,
  updateBuyerCartItemQuantityController,
  getBuyerBookingsController,
  createBuyerBookingController,
  cancelBuyerBookingController,
  sendUpdateProfileOtpController,
} from './buyer.controller';

export const buyerRouter = Router();

buyerRouter.use(requireAuth);

buyerRouter.get('/profile', getBuyerProfileController);
buyerRouter.post('/profile/send-update-otp', sendUpdateProfileOtpController);
buyerRouter.put('/profile', updateBuyerProfileController);
buyerRouter.post('/profile/change-password', changeBuyerPasswordController);

buyerRouter.get('/cart', getBuyerCartController);
buyerRouter.post('/cart/items', addBuyerCartItemController);
buyerRouter.delete('/cart/unavailable', clearUnavailableCartItemsController);
buyerRouter.patch('/cart/items/:itemId', updateBuyerCartItemQuantityController);
buyerRouter.delete('/cart/items/:itemId', removeBuyerCartItemController);

buyerRouter.get('/wishlist', getBuyerWishlistController);
buyerRouter.post('/wishlist/items', addBuyerWishlistItemController);
buyerRouter.delete('/wishlist/items/:itemId', removeBuyerWishlistItemController);

buyerRouter.get('/watchlist', getBuyerWishlistController);
buyerRouter.post('/watchlist/items', addBuyerWishlistItemController);
buyerRouter.delete('/watchlist/items/:itemId', removeBuyerWishlistItemController);
buyerRouter.post('/watchlist/items/:itemId/move-to-cart', moveBuyerWatchlistItemToCartController);

buyerRouter.get('/addresses', getBuyerAddressesController);
buyerRouter.post('/addresses', addBuyerAddressController);
buyerRouter.put('/addresses/:addressId', updateBuyerAddressController);
buyerRouter.delete('/addresses/:addressId', deleteBuyerAddressController);
buyerRouter.patch('/addresses/:addressId/default', setDefaultBuyerAddressController);

buyerRouter.get('/orders', getBuyerOrdersController);
buyerRouter.post('/orders', createBuyerOrderController);
buyerRouter.get('/orders/:orderId', getOrderByIdController);
buyerRouter.patch('/orders/:orderId/cancel', cancelOrderController);

buyerRouter.get('/bookings', getBuyerBookingsController);
buyerRouter.post('/bookings', createBuyerBookingController);
buyerRouter.patch('/bookings/:bookingId/cancel', cancelBuyerBookingController);