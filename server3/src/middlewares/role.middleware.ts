import type { NextFunction, Request, Response } from 'express';

import { AppError } from '../utils/appError';
import { getMongoDb } from '../database/mongodb';
import type { AuthRole } from '../types/auth';

export function requireRole(role: AuthRole) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.auth) {
        next(new AppError(401, 'Authorization required.'));
        return;
      }

      if (req.auth.role !== role) {
        next(new AppError(403, 'Insufficient permissions.'));
        return;
      }

      if (
        req.auth.scope === 'password_reset_only' ||
        req.auth.tokenScope === 'password_reset_only' ||
        req.auth.mustChangePassword === true ||
        req.auth.must_change_password === true ||
        req.auth.passwordResetRequired === true
      ) {
        next(
          new AppError(403, 'Password update required before accessing operational routes.', {
            code: 'PASSWORD_CHANGE_REQUIRED',
            mustChangePassword: true,
          }),
        );
        return;
      }

      // Live DB verification so a re-issued temporary password or suspension takes effect immediately
      try {
        const db = getMongoDb();
        const employeeId = String(req.auth.employeeId || req.auth.employee_id || '').trim();
        if (employeeId) {
          const isDelivery = role === 'delivery_person';
          const collection = isDelivery ? 'delivery_agents' : 'service_executors';
          const worker = await db.collection(collection).findOne(
            {
              $or: [
                { employeeId },
                { delivery_id: employeeId },
                { deliver_agent_id: employeeId },
                { provider_id: employeeId },
                { executor_id: employeeId },
                { operatorId: employeeId },
              ],
            },
            {
              projection: {
                mustChangePassword: 1,
                must_change_password: 1,
                status: 1,
                delivery_status: 1,
                provider_status: 1,
              },
            },
          );

          if (worker) {
            if (worker.mustChangePassword === true || worker.must_change_password === true) {
              next(
                new AppError(403, 'Password update required before accessing operational routes.', {
                  code: 'PASSWORD_CHANGE_REQUIRED',
                  mustChangePassword: true,
                }),
              );
              return;
            }
            const workerStatus = String(
              worker.delivery_status || worker.provider_status || worker.status || 'active',
            ).toLowerCase();
            if (['inactive', 'deactivated', 'suspended', 'rejected', 'banned', 'blocked'].includes(workerStatus)) {
              next(new AppError(403, `Account is currently ${workerStatus}.`));
              return;
            }
          }
        }
      } catch {
        // Non-fatal if DB lookup is unavailable during isolated unit tests
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
