import { Router } from 'express';

import {
  getApplicationStatusController,
  submitDeliveryApplicationController,
  submitServiceExecutorApplicationController,
} from './application.controller';

export const applicationRouter = Router();

applicationRouter.post('/delivery-agent', submitDeliveryApplicationController);
applicationRouter.post('/service-executor', submitServiceExecutorApplicationController);
applicationRouter.get('/status', getApplicationStatusController);