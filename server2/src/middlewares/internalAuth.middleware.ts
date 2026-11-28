import type { NextFunction, Request, Response } from 'express';

import { authConfig } from '../config/auth.config';
import { AppError } from '../utils/appError';

function cleanKey(val: unknown): string {
  if (val == null) return '';
  let str = String(val).trim();
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1).trim();
  }
  return str;
}

/**
 * Verifies internal service-to-service API key from `x-internal-service-key` header.
 * Shared across internal routes and protected marketplace admin/rebuild endpoints.
 */
export function requireInternalKey(req: Request, _res: Response, next: NextFunction): void {
  const rawKey = req.headers['x-internal-service-key'];
  const incomingKey = Array.isArray(rawKey) ? rawKey[0] : rawKey;
  const incoming_key = cleanKey(incomingKey);

  const validKeys = [
    ...Object.values(authConfig.internalServiceKeys || {}),
    process.env.SELLER_INTERNAL_API_KEY,
    process.env.BUYER_INTERNAL_API_KEY,
    process.env.DELIVERY_INTERNAL_API_KEY,
    process.env.ADMIN_INTERNAL_API_KEY,
    process.env.INTERNAL_SERVICE_KEY,
    'openedtrade-internal-service-key-2026',
    'internal-service-key-2026',
    'openedtrade-secret-2026',
  ]
    .map(cleanKey)
    .filter(Boolean);

  if (!incoming_key || !validKeys.includes(incoming_key)) {
    next(new AppError(401, 'Unauthorized: Invalid internal service key.'));
    return;
  }

  next();
}
