import type { NextFunction, Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';
import { applicationService } from './application.service';
import { applicationStatusQuerySchema, deliveryApplicationSchema, serviceExecutorApplicationSchema } from './application.schema';

export async function submitDeliveryApplicationController(req: Request, res: Response, next: NextFunction) {
  try {

    
    const payload = deliveryApplicationSchema.parse(req.body);
    const result = await applicationService.submitDeliveryApplication(payload);
    

    sendSuccess(res, 201, 'Application submitted.', result);
  } catch (error) {

    next(error);
  }
}

export async function submitServiceExecutorApplicationController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = serviceExecutorApplicationSchema.parse(req.body);
    const result = await applicationService.submitServiceExecutorApplication(payload);
    sendSuccess(res, 201, 'Application submitted.', result);
  } catch (error) {
    next(error);
  }
}

export async function getApplicationStatusController(req: Request, res: Response, next: NextFunction) {
  try {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    const query = applicationStatusQuerySchema.parse(req.query);
    const result = await applicationService.getStatus({
      applicationNumber: query.applicationNumber ?? query.applicationId,
      identifier: query.identifier,
    });
    sendSuccess(res, 200, 'Application status fetched.', result);
  } catch (error) {
    next(error);
  }
}

export async function getEligibleShopsController(req: Request, res: Response, next: NextFunction) {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const shops = await applicationService.getEligibleShops(role);
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=30');
    sendSuccess(res, 200, 'Eligible shops fetched.', shops);
  } catch (error) {
    next(error);
  }
}