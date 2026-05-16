import type { NextFunction, Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';
import { applicationService } from './application.service';
import { applicationStatusQuerySchema, deliveryApplicationSchema, serviceExecutorApplicationSchema } from './application.schema';

export async function submitDeliveryApplicationController(req: Request, res: Response, next: NextFunction) {
  try {
    const timestamp = new Date().toISOString();
    console.log(`[submitDeliveryApplicationController] ${timestamp} | Delivery application submission request received`);
    console.log('[submitDeliveryApplicationController] Email:', req.body?.email);
    console.log('[submitDeliveryApplicationController] Uploads count:', req.body?.uploads?.length || 0);
    
    const payload = deliveryApplicationSchema.parse(req.body);
    const result = await applicationService.submitDeliveryApplication(payload);
    
    console.log(`[submitDeliveryApplicationController] ${timestamp} | Delivery application submitted successfully. ID:`, result.applicationNumber);
    sendSuccess(res, 201, 'Application submitted.', result);
  } catch (error) {
    console.error('[submitDeliveryApplicationController] Error:', error);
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