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
  getOrderTrackingController,
  cancelOrderController,
  getBuyerProfileController,
  getBuyerWishlistController,
  moveBuyerWatchlistItemToCartController,
  removeBuyerCartItemController,
  clearUnavailableCartItemsController,
  removeBuyerWishlistItemController,
  setDefaultBuyerAddressController,
  updateBuyerAddressController,
  updateBuyerPreferencesController,
  updateBuyerProfileController,
  updateBuyerCartItemQuantityController,
  getBuyerBookingsController,
  createBuyerBookingController,
  cancelBuyerBookingController,
  deleteBuyerAccountController,
  sendUpdateProfileOtpController,
} from './buyer.controller';

export const buyerRouter = Router();

buyerRouter.use(requireAuth);

buyerRouter.get('/profile', getBuyerProfileController);
buyerRouter.post('/profile/send-update-otp', sendUpdateProfileOtpController);
buyerRouter.put('/profile', updateBuyerProfileController);
buyerRouter.delete('/profile', deleteBuyerAccountController);
buyerRouter.put('/preferences', updateBuyerPreferencesController);
buyerRouter.post('/profile/change-password', changeBuyerPasswordController);
buyerRouter.delete('/account', deleteBuyerAccountController);

buyerRouter.get('/cart', getBuyerCartController);
buyerRouter.post('/cart/items', addBuyerCartItemController);
buyerRouter.delete('/cart/unavailable', clearUnavailableCartItemsController);
buyerRouter.patch('/cart/items/:item_id', updateBuyerCartItemQuantityController);
buyerRouter.delete('/cart/items/:item_id', removeBuyerCartItemController);

buyerRouter.get('/wishlist', getBuyerWishlistController);
buyerRouter.post('/wishlist/items', addBuyerWishlistItemController);
buyerRouter.delete('/wishlist/items/:item_id', removeBuyerWishlistItemController);

buyerRouter.get('/watchlist', getBuyerWishlistController);
buyerRouter.post('/watchlist/items', addBuyerWishlistItemController);
buyerRouter.delete('/watchlist/items/:item_id', removeBuyerWishlistItemController);
buyerRouter.post('/watchlist/items/:item_id/move-to-cart', moveBuyerWatchlistItemToCartController);

buyerRouter.get('/addresses', getBuyerAddressesController);
buyerRouter.post('/addresses', addBuyerAddressController);
buyerRouter.put('/addresses/:address_id', updateBuyerAddressController);
buyerRouter.delete('/addresses/:address_id', deleteBuyerAddressController);
buyerRouter.patch('/addresses/:address_id/default', setDefaultBuyerAddressController);

buyerRouter.get('/orders', getBuyerOrdersController);
buyerRouter.post('/orders', createBuyerOrderController);
buyerRouter.get('/orders/:order_id', getOrderByIdController);
buyerRouter.get('/orders/:order_id/tracking', getOrderTrackingController);
buyerRouter.patch('/orders/:order_id/cancel', cancelOrderController);

buyerRouter.get('/bookings', getBuyerBookingsController);
buyerRouter.post('/bookings', createBuyerBookingController);
buyerRouter.patch('/bookings/:booking_id/cancel', cancelBuyerBookingController);