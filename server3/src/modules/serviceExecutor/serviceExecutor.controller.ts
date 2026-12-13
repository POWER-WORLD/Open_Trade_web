import type { NextFunction, Request, Response } from 'express';

import { serviceExecutorService } from './serviceExecutor.service';
import {
  bookingParamsSchema,
  executorListSchema,
  executorStatusSchema,
  executorCompleteSchema,
  executorProofSchema,
  executorLocationSchema,
  executorLoginSchema,
} from './serviceExecutor.schema';
import { sendSuccess } from '../../utils/response';
import { authService } from '../auth/auth.service';
import { AppError } from '../../utils/appError';

function getProviderId(req: Request): string | number {
  const provider_id = req.auth?.employeeId ?? req.auth?.provider_id;
  if (!provider_id) {
    throw new AppError(403, 'Authorization required.');
  }
  return provider_id;
}

export async function executorLoginController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = executorLoginSchema.parse(req.body);
    const identifier = (payload.employee_id || payload.email)!;
    const user = await authService.authenticate('service_operator', identifier, payload.password);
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
        provider_id: user.employeeId,
        executor_id: user.employeeId,
        provider_name: user.name,
        provider_email: user.email,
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

export async function listBookingsController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const targetExecutorId = req.params.executor_id;
    if (
      targetExecutorId &&
      req.auth?.employeeId !== targetExecutorId &&
      String(provider_id) !== String(targetExecutorId)
    ) {
      throw new AppError(403, 'You can only access your assigned bookings.');
    }

    const query = executorListSchema.parse(req.query);
    const data = await serviceExecutorService.listBookings(provider_id, query);
    sendSuccess(res, 200, 'Bookings fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getBookingController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const params = bookingParamsSchema.parse(req.params);
    const booking_id = params.id;

    if (
      booking_id === req.auth?.employeeId ||
      booking_id === String(provider_id) ||
      /^(?:SRV|EXE)-(?!ASG-)/i.test(booking_id)
    ) {
      if (booking_id !== req.auth?.employeeId && booking_id !== String(provider_id)) {
        throw new AppError(403, 'You can only access your assigned bookings.');
      }
      const query = executorListSchema.parse(req.query);
      const data = await serviceExecutorService.listBookings(provider_id, query);
      sendSuccess(res, 200, 'Bookings fetched.', data);
      return;
    }

    const booking = await serviceExecutorService.getBookingById(provider_id, booking_id);
    sendSuccess(res, 200, 'Booking fetched.', { booking });
  } catch (error) {
    next(error);
  }
}

export async function updateBookingStatusController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const params = bookingParamsSchema.parse(req.params);
    const payload = executorStatusSchema.parse(req.body);
    const booking_id = params.id;
    const service_status = payload.status;
    const result = await serviceExecutorService.updateBookingStatus(provider_id, booking_id, service_status, payload.otp, payload.notes);
    sendSuccess(res, 200, 'Status updated.', result);
  } catch (error) {
    next(error);
  }
}

export async function requestServiceOtpController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const params = bookingParamsSchema.parse(req.params);
    const result = await serviceExecutorService.requestCompletionOtp(provider_id, params.id);
    sendSuccess(res, 200, 'Buyer completion OTP dispatched.', result);
  } catch (error) {
    next(error);
  }
}

export async function completeServiceBookingController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const params = bookingParamsSchema.parse(req.params);
    const payload = executorCompleteSchema.parse(req.body);

    if (payload.beforeImages || payload.afterImages || payload.signatureName || payload.signature_name) {
      await serviceExecutorService.saveProof(provider_id, params.id, {
        beforeImages: payload.beforeImages,
        afterImages: payload.afterImages,
        signatureName: payload.signature_name || payload.signatureName,
        note: payload.notes,
      });
    }

    const result = await serviceExecutorService.updateBookingStatus(
      provider_id,
      params.id,
      'completed',
      payload.otp,
      payload.notes,
    );
    sendSuccess(res, 200, 'Service verified and completed.', result);
  } catch (error) {
    next(error);
  }
}

export async function uploadProofController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const params = bookingParamsSchema.parse(req.params);
    const payload = executorProofSchema.parse(req.body);
    const booking_id = params.id;
    const result = await serviceExecutorService.saveProof(provider_id, booking_id, payload);
    sendSuccess(res, 200, 'Proof submitted.', result);
  } catch (error) {
    next(error);
  }
}

export async function pingLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const payload = executorLocationSchema.parse(req.body);
    const booking_id = payload.bookingId;
    await serviceExecutorService.saveLocation(provider_id, booking_id, payload.latitude, payload.longitude, payload.accuracy);
    sendSuccess(res, 200, 'Location updated.', { success: true });
  } catch (error) {
    next(error);
  }
}

export async function getDashboardController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const data = await serviceExecutorService.getDashboard(provider_id);
    sendSuccess(res, 200, 'Dashboard fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getNotificationsController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const data = await serviceExecutorService.getNotifications(provider_id);
    sendSuccess(res, 200, 'Notifications fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getEarningsController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const data = await serviceExecutorService.getEarnings(provider_id);
    sendSuccess(res, 200, 'Earnings fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getPerformanceController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const data = await serviceExecutorService.getPerformance(provider_id);
    sendSuccess(res, 200, 'Performance fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function getExecutorProfileController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const data = await serviceExecutorService.getProfile(provider_id);
    sendSuccess(res, 200, 'Executor profile fetched.', data);
  } catch (error) {
    next(error);
  }
}

export async function updateExecutorProfileController(req: Request, res: Response, next: NextFunction) {
  try {
    const provider_id = getProviderId(req);
    const data = await serviceExecutorService.updateProfile(provider_id, req.body || {});
    sendSuccess(res, 200, 'Executor profile updated.', data);
  } catch (error) {
    next(error);
  }
}
