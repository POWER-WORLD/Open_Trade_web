import type { NextFunction, Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';
import { authService } from './auth.service';
import { loginSchema, refreshTokenSchema, signupSchema } from './auth.schema';

export async function signupController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = signupSchema.parse(req.body);
    const user = await authService.signup(payload);

    sendSuccess(res, 201, 'Signup successful.', { user });
  } catch (error) {
    next(error);
  }
}

export async function loginController(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = loginSchema.parse(req.body);
    const authData = await authService.login(payload);

    sendSuccess(res, 200, 'Login successful.', authData);
  } catch (error) {
    next(error);
  }
}

export async function refreshTokenController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = refreshTokenSchema.parse(req.body);
    const authData = await authService.refreshToken(payload);

    sendSuccess(res, 200, 'Token refreshed successfully.', authData);
  } catch (error) {
    next(error);
  }
}
