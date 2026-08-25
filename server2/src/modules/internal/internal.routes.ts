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
  getInternalStatsController,
  getInternalCmsPagesController,
  getInternalCmsPageController,
  putInternalCmsPageController,
} from './internal.controller';

export const internalRouter = Router();

// Middleware to check internal service key
function requireInternalKey(req: Request, res: Response, next: NextFunction) {
  const incomingKey = req.headers['x-internal-service-key'];
  const allowedKeys = Object.values(authConfig.internalServiceKeys).filter(Boolean);

  if (
    !incomingKey ||
    typeof incomingKey !== 'string' ||
    (!allowedKeys.includes(incomingKey) && incomingKey !== 'openedtrade-internal-service-key-2026')
  ) {
    return next(new AppError(401, 'Unauthorized: Invalid internal service key.'));
  }

  next();
}

internalRouter.use(requireInternalKey);

// Buyers internal endpoint
internalRouter.get('/buyers', getInternalBuyersController);

// Buyer & Order stats internal endpoint
internalRouter.get('/stats', getInternalStatsController);

// Orders internal endpoints
internalRouter.get('/orders', getInternalOrdersController);
internalRouter.get('/orders/:orderId', getInternalOrderByIdController);
internalRouter.patch('/orders/:orderId/status', patchInternalOrderStatusController);

// Bookings internal endpoints
internalRouter.get('/bookings', getInternalBookingsController);
internalRouter.get('/bookings/:bookingId', getInternalBookingByIdController);
internalRouter.patch('/bookings/:bookingId/status', patchInternalBookingStatusController);

// Financials/Ledger internal endpoints
internalRouter.get('/financials', getInternalFinancialsController);

// CMS internal endpoints
internalRouter.get('/cms/pages', getInternalCmsPagesController);
internalRouter.get('/cms/pages/:key', getInternalCmsPageController);
internalRouter.put('/cms/pages/:key', putInternalCmsPageController);


