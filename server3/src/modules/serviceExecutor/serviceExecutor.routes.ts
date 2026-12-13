import { Router } from 'express';

import { ensureMongoConnected } from '../../database/mongodb';
import { requireAuth } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import {
  executorLoginController,
  getBookingController,
  listBookingsController,
  updateBookingStatusController,
  requestServiceOtpController,
  completeServiceBookingController,
  uploadProofController,
  pingLocationController,
  getDashboardController,
  getNotificationsController,
  getEarningsController,
  getPerformanceController,
  getExecutorProfileController,
  updateExecutorProfileController,
} from './serviceExecutor.controller';

export const serviceExecutorRouter = Router();

serviceExecutorRouter.post('/login', ensureMongoConnected, executorLoginController);
serviceExecutorRouter.get('/dashboard', ensureMongoConnected, requireAuth, requireRole('service_operator'), getDashboardController);
serviceExecutorRouter.get('/bookings', ensureMongoConnected, requireAuth, requireRole('service_operator'), listBookingsController);
// Backward compatibility: explicit executor route (must precede /bookings/:id)
serviceExecutorRouter.get('/bookings/executor/:executor_id', ensureMongoConnected, requireAuth, requireRole('service_operator'), listBookingsController);
serviceExecutorRouter.get('/bookings/:id', ensureMongoConnected, requireAuth, requireRole('service_operator'), getBookingController);
serviceExecutorRouter.patch('/bookings/:id/status', ensureMongoConnected, requireAuth, requireRole('service_operator'), updateBookingStatusController);
serviceExecutorRouter.post('/bookings/:id/otp/request', ensureMongoConnected, requireAuth, requireRole('service_operator'), requestServiceOtpController);
serviceExecutorRouter.post('/bookings/:id/complete', ensureMongoConnected, requireAuth, requireRole('service_operator'), completeServiceBookingController);
serviceExecutorRouter.post('/bookings/:id/verify-otp', ensureMongoConnected, requireAuth, requireRole('service_operator'), completeServiceBookingController);
serviceExecutorRouter.post('/bookings/:id/proof', ensureMongoConnected, requireAuth, requireRole('service_operator'), uploadProofController);
serviceExecutorRouter.post('/location/update', ensureMongoConnected, requireAuth, requireRole('service_operator'), pingLocationController);
serviceExecutorRouter.get('/notifications', ensureMongoConnected, requireAuth, requireRole('service_operator'), getNotificationsController);
serviceExecutorRouter.get('/earnings', ensureMongoConnected, requireAuth, requireRole('service_operator'), getEarningsController);
serviceExecutorRouter.get('/performance', ensureMongoConnected, requireAuth, requireRole('service_operator'), getPerformanceController);
serviceExecutorRouter.get('/profile', ensureMongoConnected, requireAuth, requireRole('service_operator'), getExecutorProfileController);
serviceExecutorRouter.patch('/profile', ensureMongoConnected, requireAuth, requireRole('service_operator'), updateExecutorProfileController);
