import { Router, type Request, type Response, type NextFunction } from 'express';
import { env } from '../../config/env';
import { AppError } from '../../utils/appError';
import {
  getInternalOrdersController,
  patchInternalOrderStatusController,
  getInternalBookingsController,
  patchInternalBookingStatusController,
  getInternalFinancialsController,
} from './internal.controller';

export const internalRouter = Router();

// Middleware to check internal service key
function requireInternalKey(req: Request, res: Response, next: NextFunction) {
  const incomingKey = req.headers['x-internal-service-key'];
  const expectedKey = process.env.INTERNAL_SERVICE_KEY || 'opentrade-internal-service-key-2026';

  if (!incomingKey || incomingKey !== expectedKey) {
    return next(new AppError(401, 'Unauthorized: Invalid internal service key.'));
  }

  next();
}

internalRouter.use(requireInternalKey);

// Orders internal endpoints
internalRouter.get('/orders', getInternalOrdersController);
internalRouter.patch('/orders/:orderId/status', patchInternalOrderStatusController);

// Bookings internal endpoints
internalRouter.get('/bookings', getInternalBookingsController);
internalRouter.patch('/bookings/:bookingId/status', patchInternalBookingStatusController);

// Financials/Ledger internal endpoints
internalRouter.get('/financials', getInternalFinancialsController);
