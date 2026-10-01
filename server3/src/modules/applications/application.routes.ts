import { Router } from 'express';

import {
  getApplicationStatusController,
  getEligibleShopsController,
  submitDeliveryApplicationController,
  submitServiceExecutorApplicationController,
} from './application.controller';

export const applicationRouter = Router();

applicationRouter.get('/shops', getEligibleShopsController);
applicationRouter.post('/delivery-agent', submitDeliveryApplicationController);
applicationRouter.post('/service-executor', submitServiceExecutorApplicationController);
applicationRouter.get('/status', getApplicationStatusController);