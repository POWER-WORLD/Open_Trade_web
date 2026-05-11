import type { Response } from 'express';

export function sendSuccess<T>(res: Response, statusCode: number, message: string, data: T): void {
  res.status(statusCode).json({
    success: true,
    message,
    data,
    error: null,
  });
}

export function sendError(res: Response, statusCode: number, message: string, error: unknown): void {
  res.status(statusCode).json({
    success: false,
    message,
    data: null,
    error,
  });
}
