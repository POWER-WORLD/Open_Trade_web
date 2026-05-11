import type { NextFunction, Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';
import { authService } from './auth.service';
import { loginSchema } from './auth.schema';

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
      },
    });
  } catch (error) {
    next(error);
  }
}
