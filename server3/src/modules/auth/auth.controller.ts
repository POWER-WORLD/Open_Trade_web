import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import { tryDecodeAuthToken } from '../../middlewares/auth.middleware';
import { authService, type AuthUser } from './auth.service';
import { loginSchema, publicLoginSchema, updateInitialPasswordSchema } from './auth.schema';

function formatAuthResponse(token: string, user: AuthUser) {
  const mustChange = Boolean(user.mustChangePassword);
  return {
    token,
    mustChangePassword: mustChange,
    must_change_password: mustChange,
    passwordResetRequired: mustChange,
    tokenScope: user.tokenScope,
    user: {
      role: user.role,
      employee_id: user.employeeId,
      ...(user.role === 'delivery_person'
        ? { deliver_agent_id: user.employeeId }
        : { executor_id: user.employeeId }),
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
  };
}

export async function publicLoginController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = publicLoginSchema.parse(req.body);
    const identifier = payload.employee_id ?? payload.email ?? '';
    const user = await authService.authenticateAny(identifier, payload.password);

    if (payload.role) {
      const normalizedRequested =
        payload.role === 'delivery_person' || payload.role === 'delivery-agent'
          ? 'delivery_person'
          : 'service_operator';

      if (user.role !== normalizedRequested) {
        if (normalizedRequested === 'delivery_person') {
          throw new AppError(
            403,
            'This account is registered as a Service Executor. Please sign in via the Service Executor Portal (serviceexecuter.openedtrade.com).',
          );
        }
        throw new AppError(
          403,
          'This account is registered as a Delivery Agent. Please sign in via the Delivery Agent Portal (deliveryagent.openedtrade.com).',
        );
      }
    }

    const token = authService.issueToken(user);
    sendSuccess(res, 200, 'Login successful.', formatAuthResponse(token, user));
  } catch (error) {
    next(error);
  }
}

export async function meController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) {
      throw new AppError(401, 'Authorization required.');
    }

    const user = await authService.getSessionProfile(req.auth);
    sendSuccess(res, 200, 'Session fetched.', { user });
  } catch (error) {
    next(error);
  }
}

export async function loginController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = loginSchema.parse(req.body);
    const identifier = payload.employee_id ?? payload.email ?? '';

    const user = await authService.authenticate(payload.role, identifier, payload.password);
    const token = authService.issueToken(user);
    sendSuccess(res, 200, 'Login successful.', formatAuthResponse(token, user));
  } catch (error) {
    next(error);
  }
}

export async function updateInitialPasswordController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = updateInitialPasswordSchema.parse(req.body);
    const auth = tryDecodeAuthToken(req);
    const identifier = payload.employee_id ?? payload.employeeId ?? payload.email ?? '';
    const currentPassword = payload.current_password ?? payload.currentPassword;
    const newPassword = payload.new_password ?? payload.newPassword ?? '';

    const { token, user } = await authService.updateInitialPassword({
      auth,
      identifier,
      currentPassword,
      newPassword,
      role: payload.role,
    });

    sendSuccess(
      res,
      200,
      'Password updated successfully. Permanent password is now active.',
      formatAuthResponse(token, user),
    );
  } catch (error) {
    next(error);
  }
}
