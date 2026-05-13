import type { NextFunction, Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';
import { applicationService } from './application.service';
import { applicationStatusQuerySchema, deliveryApplicationSchema, serviceExecutorApplicationSchema } from './application.schema';

export function submitDeliveryApplicationController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = deliveryApplicationSchema.parse(req.body);
    const result = applicationService.submitDeliveryApplication(payload);
    sendSuccess(res, 201, 'Application submitted.', result);
  } catch (error) {
    next(error);
  }
}

export function submitServiceExecutorApplicationController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = serviceExecutorApplicationSchema.parse(req.body);
    const result = applicationService.submitServiceExecutorApplication(payload);
    sendSuccess(res, 201, 'Application submitted.', result);
  } catch (error) {
    next(error);
  }
}

export function getApplicationStatusController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = applicationStatusQuerySchema.parse(req.query);
    const result = applicationService.getStatus(query);
    sendSuccess(res, 200, 'Application status fetched.', result);
  } catch (error) {
    next(error);
  }
}