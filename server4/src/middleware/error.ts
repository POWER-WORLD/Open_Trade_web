import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({
    success: false,
    error: 'Route not found.'
  });
}

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const statusCode = err.statusCode || err.status || 500;
  
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: 'Validation failed.',
      details: err.flatten()
    });
    return;
  }




  res.status(statusCode).json({
    success: false,
    error: err.message || 'Internal server error.'
  });
}
