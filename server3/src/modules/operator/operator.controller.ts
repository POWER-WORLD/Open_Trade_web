import type { NextFunction, Request, Response } from 'express';

import { operatorService } from './operator.service';
import { operatorParamsSchema, bookingParamsSchema, completionStatusSchema, paginationSchema } from './operator.schema';
import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';

export async function getAssignedBookingsController(req: Request, res: Response, next: NextFunction) {
  try {
    const params = operatorParamsSchema.parse(req.params);
    const query = paginationSchema.parse(req.query);

    if (!req.auth?.operatorId || req.auth.employeeId !== params.operator_id) {
      throw new AppError(403, 'You can only access your assigned bookings.');
    }

    const result = await operatorService.getAssignedBookings(req.auth.operatorId, query.page, query.limit);
    sendSuccess(res, 200, 'Assigned bookings fetched.', result);
  } catch (error) {
    next(error);
  }
}

export async function updateBookingStatusController(req: Request, res: Response, next: NextFunction) {
  try {
    const params = bookingParamsSchema.parse(req.params);
    const payload = completionStatusSchema.parse(req.body);

    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }

    const updated = await operatorService.updateBookingStatus(req.auth.operatorId, params.id, payload.status, payload.otp, payload.notes);
    sendSuccess(res, 200, 'Booking status updated.', { booking: updated });
  } catch (error) {
    next(error);
  }
}

export async function getOperatorDashboardController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }

    const data = await operatorService.getDashboard(req.auth.operatorId);
    sendSuccess(res, 200, 'Operator dashboard fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getOperatorNotificationsController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }

    const data = await operatorService.getNotifications(req.auth.operatorId);
    sendSuccess(res, 200, 'Operator notifications fetched.', data);
  } catch (error) {
    next(error);
  }
}
