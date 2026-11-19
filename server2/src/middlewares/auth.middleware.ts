import type { NextFunction, Request, Response } from 'express';

import { verifyAccessToken } from '../utils/token';
import { AppError } from '../utils/appError';

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, 'Authorization token is missing or invalid.'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();

  try {
    const payload = verifyAccessToken(token);

    if (payload.type !== 'access') {
      next(new AppError(401, 'Invalid token type.'));
      return;
    }

    req.auth = {
      buyer_id: payload.buyer_id,
      user_id: payload.user_id,
      token,
    };

    next();
  } catch {
    next(new AppError(401, 'Invalid or expired authorization token.'));
  }
}

/**
 * Extracts and asserts the authenticated buyer_id from the Express request.
 * Centralized utility shared across controllers (buyer, marketplace, review).
 */
export function requireBuyerId(req: Request): string {
  const buyer_id = req.auth?.buyer_id;

  if (!buyer_id) {
    throw new AppError(401, 'Authorization required.');
  }

  return buyer_id;
}
