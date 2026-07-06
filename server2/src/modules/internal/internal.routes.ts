import { Router, type Request, type Response, type NextFunction } from 'express';
import { authConfig } from '../../config/auth.config';
import { AppError } from '../../utils/appError';
import {
  getInternalOrdersController,
  patchInternalOrderStatusController,
  getInternalBookingsController,
  patchInternalBookingStatusController,
  getInternalFinancialsController,
  getInternalBuyersController,
  getInternalStatsController,
} from './internal.controller';

export const internalRouter = Router();

// Middleware to check internal service key
function requireInternalKey(req: Request, res: Response, next: NextFunction) {
  const incomingKey = req.headers['x-internal-service-key'];
  const expectedKey = authConfig.internalServiceKeys.buyer;

  if (!incomingKey || incomingKey !== expectedKey) {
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
internalRouter.patch('/orders/:orderId/status', patchInternalOrderStatusController);

// Bookings internal endpoints
internalRouter.get('/bookings', getInternalBookingsController);
internalRouter.patch('/bookings/:bookingId/status', patchInternalBookingStatusController);

// Financials/Ledger internal endpoints
internalRouter.get('/financials', getInternalFinancialsController);

