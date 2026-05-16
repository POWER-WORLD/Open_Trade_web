import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../../utils/appError';
import { sendSuccess } from '../../utils/response';
import { authService } from './auth.service';
import { loginSchema, publicLoginSchema } from './auth.schema';

export async function publicLoginController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = publicLoginSchema.parse(req.body);
    const identifier = payload.employee_id ?? payload.email ?? '';
    const user = await authService.authenticateAny(identifier, payload.password);
    const token = authService.issueToken(user);

    sendSuccess(res, 200, 'Login successful.', {
      token,
      user: {
        role: user.role,
        employee_id: user.employeeId,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function meController(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) {
      throw new AppError(401, 'Authorization required.');
    }

    sendSuccess(res, 200, 'Session fetched.', {
      user: req.auth,
    });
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

    sendSuccess(res, 200, 'Login successful.', {
      token,
      user: {
        role: user.role,
        employee_id: user.employeeId,
        name: user.name,
        email: user.email,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
}
