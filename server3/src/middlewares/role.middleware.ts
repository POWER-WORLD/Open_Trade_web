import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../utils/appError';
import type { AuthRole } from '../types/auth';

export function requireRole(role: AuthRole) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      next(new AppError(401, 'Authorization required.'));
      return;
    }

    if (req.auth.role !== role) {
      next(new AppError(403, 'Insufficient permissions.'));
      return;
    }

    next();
  };
}
