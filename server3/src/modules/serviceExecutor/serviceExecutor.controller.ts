import type { NextFunction, Request, Response } from 'express';

import { serviceExecutorService } from './serviceExecutor.service';
import { bookingParamsSchema, executorListSchema, executorStatusSchema, executorProofSchema, executorLocationSchema, executorLoginSchema } from './serviceExecutor.schema';
import { sendSuccess } from '../../utils/response';
import { authService } from '../auth/auth.service';
import { AppError } from '../../utils/appError';

export async function executorLoginController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = executorLoginSchema.parse(req.body);
    const user = await authService.authenticate('service_operator', payload.employee_id, payload.password);
    const token = authService.issueToken(user);

    sendSuccess(res, 200, 'Login successful.', {
      token,
      user: { role: user.role, employee_id: user.employeeId, name: user.name, email: user.email }
    });
  } catch (error) {
    next(error);
  }
}

export async function listBookingsController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const query = executorListSchema.parse(req.query);
    const data = await serviceExecutorService.listBookings(req.auth.operatorId, query);
    sendSuccess(res, 200, 'Bookings fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getBookingController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const params = bookingParamsSchema.parse(req.params);
    const booking = await serviceExecutorService.getBookingById(req.auth.operatorId, params.id);
    sendSuccess(res, 200, 'Booking fetched.', { booking });
  } catch (error) {
    next(error);
  }
}

export async function updateBookingStatusController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const params = bookingParamsSchema.parse(req.params);
    const payload = executorStatusSchema.parse(req.body);
    const result = await serviceExecutorService.updateBookingStatus(req.auth.operatorId, params.id, payload.status, payload.otp, payload.notes);
    sendSuccess(res, 200, 'Status updated.', result);
  } catch (error) {
    next(error);
  }
}

export async function uploadProofController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const params = bookingParamsSchema.parse(req.params);
    const payload = executorProofSchema.parse(req.body);
    const result = await serviceExecutorService.saveProof(req.auth.operatorId, params.id, payload);
    sendSuccess(res, 200, 'Proof submitted.', result);
  } catch (error) {
    next(error);
  }
}

export async function pingLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const payload = executorLocationSchema.parse(req.body);
    await serviceExecutorService.saveLocation(req.auth.operatorId, payload.bookingId, payload.latitude, payload.longitude, payload.accuracy);
    sendSuccess(res, 200, 'Location updated.', { success: true });
  } catch (error) {
    next(error);
  }
}

export async function getDashboardController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const data = await serviceExecutorService.getDashboard(req.auth.operatorId);
    sendSuccess(res, 200, 'Dashboard fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getNotificationsController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const data = await serviceExecutorService.getNotifications(req.auth.operatorId);
    sendSuccess(res, 200, 'Notifications fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getEarningsController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const data = await serviceExecutorService.getEarnings(req.auth.operatorId);
    sendSuccess(res, 200, 'Earnings fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getPerformanceController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth?.operatorId) {
      throw new AppError(403, 'Authorization required.');
    }
    const data = await serviceExecutorService.getPerformance(req.auth.operatorId);
    sendSuccess(res, 200, 'Performance fetched.', data);
  } catch (error) {
    next(error);
  }
}
