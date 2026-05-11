import { Router } from 'express';

import { requireAuth } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { getAssignedOrdersController, updateOrderStatusController, pingLocationController } from './delivery.controller';

export const deliveryRouter = Router();

deliveryRouter.get('/orders/:agent_id', requireAuth, requireRole('delivery_person'), getAssignedOrdersController);
deliveryRouter.patch('/order/:id/status', requireAuth, requireRole('delivery_person'), updateOrderStatusController);
deliveryRouter.post('/location', requireAuth, pingLocationController);
