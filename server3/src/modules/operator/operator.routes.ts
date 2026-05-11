import { Router } from 'express';

import { requireAuth } from '../../middlewares/auth.middleware';
import { requireRole } from '../../middlewares/role.middleware';
import { getAssignedBookingsController, updateBookingStatusController } from './operator.controller';

export const operatorRouter = Router();

operatorRouter.get('/bookings/:operator_id', requireAuth, requireRole('service_operator'), getAssignedBookingsController);
operatorRouter.patch('/booking/:id/status', requireAuth, requireRole('service_operator'), updateBookingStatusController);
