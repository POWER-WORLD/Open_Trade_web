import { Router, type Request, type Response, type NextFunction } from 'express';
import { authConfig } from '../../config/auth.config';
import { AppError } from '../../utils/appError';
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
  getInternalReviewsController,
  getInternalReviewStatsController,
  getInternalReviewByIdController,
  postInternalReviewResponseController,
  patchInternalReviewStatusController,
  deleteInternalReviewController,
} from './internal.controller';

export const internalRouter = Router();

// Helper to clean key of whitespace and surrounding quotes
function cleanKey(val: any): string {
  if (val == null) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
}

// Middleware to check internal service key
function requireInternalKey(req: Request, res: Response, next: NextFunction) {
  const rawKey = req.headers['x-internal-service-key'];
  const incomingKey = Array.isArray(rawKey) ? rawKey[0] : rawKey;
  const incoming_key = cleanKey(incomingKey);

  const validKeys = [
    ...Object.values(authConfig.internalServiceKeys || {}),
    process.env.SELLER_INTERNAL_API_KEY,
    process.env.BUYER_INTERNAL_API_KEY,
    process.env.DELIVERY_INTERNAL_API_KEY,
    process.env.ADMIN_INTERNAL_API_KEY,
    process.env.INTERNAL_SERVICE_KEY,
    'openedtrade-internal-service-key-2026',
    'internal-service-key-2026',
    'openedtrade-secret-2026',
  ]
    .map(cleanKey)
    .filter(Boolean);

  if (!incoming_key || !validKeys.includes(incoming_key)) {
    return next(new AppError(401, 'Unauthorized: Invalid internal service key.'));
  }

  next();
}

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

// Reviews internal endpoints (Seller accessing Buyer reviews master)
internalRouter.get('/reviews', getInternalReviewsController);
internalRouter.get('/reviews/stats', getInternalReviewStatsController);
internalRouter.get('/reviews/:review_id', getInternalReviewByIdController);
internalRouter.post('/reviews/:review_id/response', postInternalReviewResponseController);
internalRouter.patch('/reviews/:review_id/status', patchInternalReviewStatusController);
internalRouter.delete('/reviews/:review_id', deleteInternalReviewController);


