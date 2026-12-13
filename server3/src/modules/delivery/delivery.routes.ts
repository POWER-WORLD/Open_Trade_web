import { Router } from 'express';

import { ensureMongoConnected } from '../../database/mongodb';
import { requireAuth } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import {
  deliveryLoginController,
  getAssignedOrdersController,
  updateOrderStatusController,
  requestDeliveryOtpController,
  completeDeliveryOrderController,
  pingLocationController,
  getDeliveryDashboardController,
  getDeliveryNotificationsController,
  listDeliveryOrdersController,
  getDeliveryOrderController,
  uploadDeliveryProofController,
  getDeliveryEarningsController,
  getDeliveryPerformanceController,
  getDeliveryProfileController,
  updateDeliveryProfileController,
} from './delivery.controller';

export const deliveryRouter = Router();

deliveryRouter.post('/login', ensureMongoConnected, deliveryLoginController);
deliveryRouter.get('/dashboard', ensureMongoConnected, requireAuth, requireRole('delivery_person'), getDeliveryDashboardController);
deliveryRouter.get('/orders', ensureMongoConnected, requireAuth, requireRole('delivery_person'), listDeliveryOrdersController);
// Backward compatible explicit agent route (must precede /orders/:id)
deliveryRouter.get('/orders/agent/:delivery_id', ensureMongoConnected, requireAuth, requireRole('delivery_person'), getAssignedOrdersController);
deliveryRouter.get('/orders/:id', ensureMongoConnected, requireAuth, requireRole('delivery_person'), getDeliveryOrderController);
deliveryRouter.patch('/orders/:id/status', ensureMongoConnected, requireAuth, requireRole('delivery_person'), updateOrderStatusController);
deliveryRouter.post('/orders/:id/otp/request', ensureMongoConnected, requireAuth, requireRole('delivery_person'), requestDeliveryOtpController);
deliveryRouter.post('/orders/:id/complete', ensureMongoConnected, requireAuth, requireRole('delivery_person'), completeDeliveryOrderController);
deliveryRouter.post('/orders/:id/verify-otp', ensureMongoConnected, requireAuth, requireRole('delivery_person'), completeDeliveryOrderController);
deliveryRouter.post('/orders/:id/proof', ensureMongoConnected, requireAuth, requireRole('delivery_person'), uploadDeliveryProofController);
deliveryRouter.get('/notifications', ensureMongoConnected, requireAuth, requireRole('delivery_person'), getDeliveryNotificationsController);
deliveryRouter.get('/earnings', ensureMongoConnected, requireAuth, requireRole('delivery_person'), getDeliveryEarningsController);
deliveryRouter.get('/performance', ensureMongoConnected, requireAuth, requireRole('delivery_person'), getDeliveryPerformanceController);
deliveryRouter.get('/profile', ensureMongoConnected, requireAuth, requireRole('delivery_person'), getDeliveryProfileController);
deliveryRouter.patch('/profile', ensureMongoConnected, requireAuth, requireRole('delivery_person'), updateDeliveryProfileController);
deliveryRouter.post('/location/update', ensureMongoConnected, requireAuth, requireRole('delivery_person'), pingLocationController);
