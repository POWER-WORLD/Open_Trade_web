import type { NextFunction, Request, Response } from 'express';

import { deliveryService } from './delivery.service';
import {
  deliveryParamsSchema,
  orderParamsSchema,
  deliveryStatusSchema,
  paginationSchema,
  deliveryListSchema,
  deliveryProofSchema,
  deliveryLocationSchema,
  deliveryLoginSchema,
} from './delivery.schema';
import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import { authService } from '../auth/auth.service';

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

    const updated = await deliveryService.updateOrderStatus(
      req.auth.agentId,
      params.id,
      payload.status,
      payload.otp,
      payload.notes,
      payload.codCollectedAmount,
    );
    sendSuccess(res, 200, 'Order status updated.', { order: updated });
  } catch (error) {
    next(error);
  }
}

export async function pingLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const payload = deliveryLocationSchema.parse(req.body);
    await deliveryService.saveLocation(req.auth.agentId, payload.orderId, payload.latitude, payload.longitude, payload.accuracy);
    sendSuccess(res, 200, 'Location updated.', { success: true });
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryDashboardController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const data = await deliveryService.getDashboard(req.auth.agentId);
    sendSuccess(res, 200, 'Delivery dashboard fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryNotificationsController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const data = await deliveryService.getNotifications(req.auth.agentId);
    sendSuccess(res, 200, 'Delivery notifications fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function listDeliveryOrdersController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const query = deliveryListSchema.parse(req.query);
    const data = await deliveryService.listOrders(req.auth.agentId, query);
    sendSuccess(res, 200, 'Orders fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryOrderController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const params = orderParamsSchema.parse(req.params);
    const order = await deliveryService.getOrderById(req.auth.agentId, params.id);
    sendSuccess(res, 200, 'Order fetched.', { order });
  } catch (error) {
    next(error);
  }
}

export async function uploadDeliveryProofController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const params = orderParamsSchema.parse(req.params);
    const payload = deliveryProofSchema.parse(req.body);
    const order = await deliveryService.saveProof(req.auth.agentId, params.id, payload);
    sendSuccess(res, 200, 'Proof submitted.', { order });
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryEarningsController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const data = await deliveryService.getEarnings(req.auth.agentId);
    sendSuccess(res, 200, 'Earnings fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryPerformanceController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.agentId) {
      throw new AppError(403, 'Authorization required.');
    }

    const data = await deliveryService.getPerformance(req.auth.agentId);
    sendSuccess(res, 200, 'Performance fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function deliveryLoginController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = deliveryLoginSchema.parse(req.body);
    const user = await authService.authenticate('delivery_person', payload.employee_id, payload.password);
    const token = authService.issueToken(user);

    sendSuccess(res, 200, 'Login successful.', {
      token,
      user: {
        role: user.role,
        employee_id: user.employeeId,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    next(error);
  }
}

