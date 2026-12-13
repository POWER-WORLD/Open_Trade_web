import type { NextFunction, Request, Response } from 'express';

import { deliveryService } from './delivery.service';
import {
  deliveryParamsSchema,
  orderParamsSchema,
  deliveryStatusSchema,
  deliveryCompleteSchema,
  paginationSchema,
  deliveryListSchema,
  deliveryProofSchema,
  deliveryLocationSchema,
  deliveryLoginSchema,
} from './delivery.schema';
import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import { authService } from '../auth/auth.service';

function getDeliveryId(req: Request): string | number {
  const delivery_id = req.auth?.employeeId ?? req.auth?.delivery_id;
  if (!delivery_id) {
    throw new AppError(403, 'Authorization required.');
  }
  return delivery_id;
}

export async function getAssignedOrdersController(req: Request, res: Response, next: NextFunction) {
  try {
    const params = deliveryParamsSchema.parse(req.params);
    const query = paginationSchema.parse(req.query);
    const delivery_id = getDeliveryId(req);
    const targetAgentId = params.delivery_id ?? params.agent_id;

    if (targetAgentId && req.auth?.employeeId !== targetAgentId && String(delivery_id) !== String(targetAgentId)) {
      throw new AppError(403, 'You can only access your assigned orders.');
    }

    const result = await deliveryService.getAssignedOrders(delivery_id, query.page, query.limit);
    sendSuccess(res, 200, 'Assigned orders fetched.', result);
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatusController(req: Request, res: Response, next: NextFunction) {
  try {
    const params = orderParamsSchema.parse(req.params);
    const payload = deliveryStatusSchema.parse(req.body);
    const delivery_id = getDeliveryId(req);
    const order_id = (params.order_id || params.id)!;
    const delivery_status = payload.delivery_status || payload.status!;
    const codCollectedAmount = payload.payment_cod_collected_amount ?? payload.codCollectedAmount;

    const updated = await deliveryService.updateOrderStatus(
      delivery_id,
      order_id,
      delivery_status,
      payload.otp,
      payload.notes,
      codCollectedAmount,
    );
    sendSuccess(res, 200, 'Order status updated.', { order: updated });
  } catch (error) {
    next(error);
  }
}

export async function requestDeliveryOtpController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const params = orderParamsSchema.parse(req.params);
    const order_id = (params.order_id || params.id)!;
    const result = await deliveryService.requestCompletionOtp(delivery_id, order_id);
    sendSuccess(res, 200, 'Buyer completion OTP dispatched.', result);
  } catch (error) {
    next(error);
  }
}

export async function completeDeliveryOrderController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const params = orderParamsSchema.parse(req.params);
    const order_id = (params.order_id || params.id)!;
    const payload = deliveryCompleteSchema.parse(req.body);

    if (payload.photoUrl || payload.delivery_proof_image_url || payload.signatureName || payload.signature_name) {
      await deliveryService.saveProof(delivery_id, order_id, {
        photoUrl: payload.delivery_proof_image_url || payload.photoUrl,
        signatureName: payload.signature_name || payload.signatureName,
        note: payload.notes,
      });
    }

    const codCollectedAmount = payload.payment_cod_collected_amount ?? payload.codCollectedAmount;
    const updated = await deliveryService.updateOrderStatus(
      delivery_id,
      order_id,
      'delivered',
      payload.otp,
      payload.notes,
      codCollectedAmount,
    );
    sendSuccess(res, 200, 'Delivery verified and completed.', { order: updated });
  } catch (error) {
    next(error);
  }
}

export async function pingLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const payload = deliveryLocationSchema.parse(req.body);
    const order_id = payload.order_id || payload.orderId!;
    const latitude = payload.delivery_latitude ?? payload.latitude!;
    const longitude = payload.delivery_longitude ?? payload.longitude!;

    await deliveryService.saveLocation(delivery_id, order_id, latitude, longitude, payload.accuracy);
    sendSuccess(res, 200, 'Location updated.', { success: true });
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryDashboardController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const data = await deliveryService.getDashboard(delivery_id);
    sendSuccess(res, 200, 'Delivery dashboard fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryNotificationsController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const data = await deliveryService.getNotifications(delivery_id);
    sendSuccess(res, 200, 'Delivery notifications fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function listDeliveryOrdersController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const query = deliveryListSchema.parse(req.query);
    const data = await deliveryService.listOrders(delivery_id, query);
    sendSuccess(res, 200, 'Orders fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryOrderController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const params = orderParamsSchema.parse(req.params);
    const order_id = (params.order_id || params.id)!;

    if (
      order_id === req.auth?.employeeId ||
      order_id === String(delivery_id) ||
      /^DLV-(?!ASG-)/i.test(order_id)
    ) {
      if (order_id !== req.auth?.employeeId && order_id !== String(delivery_id)) {
        throw new AppError(403, 'You can only access your assigned orders.');
      }
      const query = paginationSchema.parse(req.query);
      const result = await deliveryService.getAssignedOrders(delivery_id, query.page, query.limit);
      sendSuccess(res, 200, 'Assigned orders fetched.', result);
      return;
    }

    const order = await deliveryService.getOrderById(delivery_id, order_id);
    sendSuccess(res, 200, 'Order fetched.', { order });
  } catch (error) {
    next(error);
  }
}

export async function uploadDeliveryProofController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const params = orderParamsSchema.parse(req.params);
    const order_id = (params.order_id || params.id)!;
    const payload = deliveryProofSchema.parse(req.body);
    const normalizedProof = {
      photoUrl: payload.delivery_proof_image_url || payload.photoUrl,
      otp: payload.otp,
      signatureName: payload.signature_name || payload.signatureName,
      note: payload.delivery_proof_notes || payload.note,
    };
    const order = await deliveryService.saveProof(delivery_id, order_id, normalizedProof);
    sendSuccess(res, 200, 'Proof submitted.', { order });
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryEarningsController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const data = await deliveryService.getEarnings(delivery_id);
    sendSuccess(res, 200, 'Earnings fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryPerformanceController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const data = await deliveryService.getPerformance(delivery_id);
    sendSuccess(res, 200, 'Performance fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getDeliveryProfileController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const data = await deliveryService.getProfile(delivery_id);
    sendSuccess(res, 200, 'Delivery profile fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function updateDeliveryProfileController(req: Request, res: Response, next: NextFunction) {
  try {
    const delivery_id = getDeliveryId(req);
    const data = await deliveryService.updateProfile(delivery_id, req.body || {});
    sendSuccess(res, 200, 'Delivery profile updated.', data);
  } catch (error) {
    next(error);
  }
}

export async function deliveryLoginController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = deliveryLoginSchema.parse(req.body);
    const identifier = (payload.delivery_id || payload.employee_id || payload.email)!;
    const user = await authService.authenticate('delivery_person', identifier, payload.password);
    const token = authService.issueToken(user);
    const mustChange = Boolean(user.mustChangePassword);

    sendSuccess(res, 200, 'Login successful.', {
      token,
      mustChangePassword: mustChange,
      must_change_password: mustChange,
      passwordResetRequired: mustChange,
      tokenScope: user.tokenScope,
      user: {
        role: user.role,
        delivery_id: user.delivery_id || user.employeeId,
        deliver_agent_id: user.employeeId,
        delivery_full_name: user.delivery_full_name || user.name,
        delivery_email: user.delivery_email || user.email,
        employee_id: user.employeeId,
        name: user.name,
        email: user.email,
        status: user.status,
        shop_id: user.shop_id ?? null,
        shop_name: user.shop_name ?? null,
        mustChangePassword: mustChange,
        must_change_password: mustChange,
        passwordResetRequired: mustChange,
        tokenScope: user.tokenScope,
      },
    });
  } catch (error) {
    next(error);
  }
}
