import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

import { env } from '../config/env';
import { logger } from '../config/logger';
import { AppError } from '../utils/appError';
import { sendError } from '../utils/response';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, `Route not found: ${req.originalUrl}`));
}

export function errorHandler(error: unknown, req: Request, res: Response, next: NextFunction): void {
  void next;

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      path: issue.path.join('.') || 'body',
      message: issue.message,
    }));

    sendError(res, 400, 'Validation failed.', details);
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    logger.error(
      {
        err: error,
        path: req.originalUrl,
        method: req.method,
      },
      'Prisma request error',
    );

    if (error.code === 'P2002') {
      sendError(res, 409, 'Conflict: duplicate resource.', {
        code: error.code,
        target: error.meta?.target,
      });
      return;
    }

    sendError(res, 500, 'Database operation failed.', {
      code: error.code,
      meta: error.meta,
    });
    return;
  }

  if (error instanceof AppError) {
    sendError(res, error.statusCode, error.message, error.error ?? null);
    return;
  }

  logger.error(
    {
      err: error,
      path: req.originalUrl,
      method: req.method,
    },
    'Unhandled request error',
  );

  sendError(res, 500, 'Internal server error.', env.nodeEnv === 'production' ? null : String(error));
}
