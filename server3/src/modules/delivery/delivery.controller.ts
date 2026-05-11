import type { NextFunction, Request, Response } from 'express';

import { deliveryService } from './delivery.service';
import { deliveryParamsSchema, orderParamsSchema, deliveryStatusSchema, paginationSchema } from './delivery.schema';
import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';

export async function getAssignedOrdersController(req: Request, res: Response, next: NextFunction) {
  try {
    const params = deliveryParamsSchema.parse(req.params);
    const query = paginationSchema.parse(req.query);

    if (!req.auth?.agentId || req.auth.employeeId !== params.agent_id) {
      throw new AppError(403, 'You can only access your assigned orders.');
    }

    const result = await deliveryService.getAssignedOrders(req.auth.agentId, query.page, query.limit);
    sendSuccess(res, 200, 'Assigned orders fetched.', result);
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatusController(req: Request, res: Response, next: NextFunction) {
  try {
    const params = orderParamsSchema.parse(req.params);
    const payload = deliveryStatusSchema.parse(req.body);

    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const updated = await deliveryService.updateOrderStatus(req.auth.agentId, params.id, payload.status, payload.otp, payload.notes);
    sendSuccess(res, 200, 'Order status updated.', { order: updated });
  } catch (error) {
    next(error);
  }
}

export async function pingLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) {
      throw new AppError(403, 'Authorization required.');
    }
    // Mock saving location
    sendSuccess(res, 200, 'Location updated.', { success: true });
  } catch (error) {
    next(error);
  }
}

