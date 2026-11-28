import { Router } from 'express';

import { ensureMongoConnected } from '../../database/mongodb';
import {
  getApplicationStatusController,
  getEligibleShopsController,
  submitDeliveryApplicationController,
  submitServiceExecutorApplicationController,
} from './application.controller';

export const applicationRouter = Router();

applicationRouter.get('/shops', getEligibleShopsController);
applicationRouter.post('/delivery-agent', ensureMongoConnected, submitDeliveryApplicationController);
applicationRouter.post('/service-executor', ensureMongoConnected, submitServiceExecutorApplicationController);
applicationRouter.get('/status', ensureMongoConnected, getApplicationStatusController);