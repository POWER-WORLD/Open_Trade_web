import { Request, Response, NextFunction } from 'express';
import { authConfig } from '../config/auth.config';

export const adminAuth = (req: Request, res: Response, next: NextFunction) => {
  const secretKey = req.headers['x-admin-secret'];

  if (!secretKey || secretKey !== authConfig.adminSecretKey) {
    return res.status(403).json({ error: 'Unauthorized. Invalid or missing admin secret.' });
  }

  next();
};
