import { Router } from 'express';

import { requireAuth } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import {
  executorLoginController,
  getBookingController,
  listBookingsController,
  updateBookingStatusController,
  uploadProofController,
  pingLocationController,
  getDashboardController,
  getNotificationsController,
  getEarningsController,
  getPerformanceController,
} from './serviceExecutor.controller';

export const serviceExecutorRouter = Router();

serviceExecutorRouter.post('/login', executorLoginController);
serviceExecutorRouter.get('/dashboard', requireAuth, requireRole('service_operator'), getDashboardController);
serviceExecutorRouter.get('/bookings', requireAuth, requireRole('service_operator'), listBookingsController);
// Backward compatibility: explicit executor route (must precede /bookings/:id)
serviceExecutorRouter.get('/bookings/executor/:executor_id', requireAuth, requireRole('service_operator'), listBookingsController);
serviceExecutorRouter.get('/bookings/:id', requireAuth, requireRole('service_operator'), getBookingController);
serviceExecutorRouter.patch('/bookings/:id/status', requireAuth, requireRole('service_operator'), updateBookingStatusController);
serviceExecutorRouter.post('/bookings/:id/proof', requireAuth, requireRole('service_operator'), uploadProofController);
serviceExecutorRouter.post('/location/update', requireAuth, requireRole('service_operator'), pingLocationController);
serviceExecutorRouter.get('/notifications', requireAuth, requireRole('service_operator'), getNotificationsController);
serviceExecutorRouter.get('/earnings', requireAuth, requireRole('service_operator'), getEarningsController);
serviceExecutorRouter.get('/performance', requireAuth, requireRole('service_operator'), getPerformanceController);
