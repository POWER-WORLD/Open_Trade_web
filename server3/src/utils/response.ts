import type { Response } from 'express';

export function sendSuccess(
  res: Response,
  statusCode: number,
  message: string,
  data?: Record<string, unknown> | unknown,
) {
  res.status(statusCode).json({
    success: true,
    message,
    data: data ?? null,
    error: null,
  });
}
