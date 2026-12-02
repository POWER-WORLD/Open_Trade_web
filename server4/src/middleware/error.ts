import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: 'Route not found.',
  });
}

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) {
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: 'Validation failed.',
      details: err.flatten(),
    });
    return;
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({
      success: false,
      error: 'Invalid JSON request body.',
    });
    return;
  }

  const rawStatus = Number(err?.statusCode || err?.status || 500);
  const statusCode = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error.'
      : err?.message || 'Internal server error.';

  res.status(statusCode).json({
    success: false,
    error: message,
  });
}
