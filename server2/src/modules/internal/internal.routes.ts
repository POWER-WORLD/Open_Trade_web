import { Router } from 'express';
import { requireInternalKey } from '../../middlewares/internalAuth.middleware';
import {
  getInternalOrdersController,
  getInternalOrderByIdController,
  patchInternalOrderStatusController,
  getInternalBookingsController,
  getInternalBookingByIdController,
  patchInternalBookingStatusController,
  getInternalFinancialsController,
  getInternalBuyersController,
  getInternalBuyerByIdController,
  patchInternalBuyerController,
  deleteInternalBuyerController,
  getInternalStatsController,
  getInternalCmsPagesController,
  getInternalCmsPageController,
  putInternalCmsPageController,
  postInternalMessageSyncController,
  postInternalNotificationController,
  getInternalReviewsController,
  getInternalReviewStatsController,
  getInternalReviewByIdController,
  postInternalReviewResponseController,
  patchInternalReviewStatusController,
  deleteInternalReviewController,
} from './internal.controller';

export const internalRouter = Router();

internalRouter.use(requireInternalKey);

// Buyers internal endpoints
internalRouter.get('/buyers', getInternalBuyersController);
internalRouter.get('/buyers/:id', getInternalBuyerByIdController);
internalRouter.patch('/buyers/:id', patchInternalBuyerController);
internalRouter.delete('/buyers/:id', deleteInternalBuyerController);

// Buyer & Order stats internal endpoint
internalRouter.get('/stats', getInternalStatsController);

// Orders internal endpoints
internalRouter.get('/orders', getInternalOrdersController);
internalRouter.get('/orders/:order_id', getInternalOrderByIdController);
internalRouter.patch('/orders/:order_id/status', patchInternalOrderStatusController);

// Bookings internal endpoints
internalRouter.get('/bookings', getInternalBookingsController);
internalRouter.get('/bookings/:booking_id', getInternalBookingByIdController);
internalRouter.patch('/bookings/:booking_id/status', patchInternalBookingStatusController);

// Financials/Ledger internal endpoints
internalRouter.get('/financials', getInternalFinancialsController);

// CMS internal endpoints
internalRouter.get('/cms/pages', getInternalCmsPagesController);
internalRouter.get('/cms/pages/:key', getInternalCmsPageController);
internalRouter.put('/cms/pages/:key', putInternalCmsPageController);

// Messages internal sync endpoint
internalRouter.post('/messages/sync', postInternalMessageSyncController);

// Notifications internal dispatch endpoint
internalRouter.post('/notifications', postInternalNotificationController);

// Reviews internal endpoints (Seller accessing Buyer reviews master)
internalRouter.get('/reviews', getInternalReviewsController);
internalRouter.get('/reviews/stats', getInternalReviewStatsController);
internalRouter.get('/reviews/:review_id', getInternalReviewByIdController);
internalRouter.post('/reviews/:review_id/response', postInternalReviewResponseController);
internalRouter.patch('/reviews/:review_id/status', patchInternalReviewStatusController);
internalRouter.delete('/reviews/:review_id', deleteInternalReviewController);


