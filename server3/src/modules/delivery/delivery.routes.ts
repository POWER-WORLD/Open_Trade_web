import { Router } from 'express';

import { requireAuth } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import {
	deliveryLoginController,
	getAssignedOrdersController,
	updateOrderStatusController,
	pingLocationController,
	getDeliveryDashboardController,
	getDeliveryNotificationsController,
	listDeliveryOrdersController,
	getDeliveryOrderController,
	uploadDeliveryProofController,
	getDeliveryEarningsController,
	getDeliveryPerformanceController,
} from './delivery.controller';

export const deliveryRouter = Router();

deliveryRouter.post('/login', deliveryLoginController);
deliveryRouter.get('/dashboard', requireAuth, requireRole('delivery_person'), getDeliveryDashboardController);
deliveryRouter.get('/orders', requireAuth, requireRole('delivery_person'), listDeliveryOrdersController);
// Backward compatible explicit agent route (must precede /orders/:id)
deliveryRouter.get('/orders/agent/:delivery_id', requireAuth, requireRole('delivery_person'), getAssignedOrdersController);
deliveryRouter.get('/orders/:id', requireAuth, requireRole('delivery_person'), getDeliveryOrderController);
deliveryRouter.patch('/orders/:id/status', requireAuth, requireRole('delivery_person'), updateOrderStatusController);
deliveryRouter.post('/orders/:id/proof', requireAuth, requireRole('delivery_person'), uploadDeliveryProofController);
deliveryRouter.get('/notifications', requireAuth, requireRole('delivery_person'), getDeliveryNotificationsController);
deliveryRouter.get('/earnings', requireAuth, requireRole('delivery_person'), getDeliveryEarningsController);
deliveryRouter.get('/performance', requireAuth, requireRole('delivery_person'), getDeliveryPerformanceController);
deliveryRouter.post('/location/update', requireAuth, requireRole('delivery_person'), pingLocationController);
