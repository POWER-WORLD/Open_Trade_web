import { PricePoliciesManagementService } from './pricePoliciesManagement.service.js';
import { PricePoliciesManagementController } from './pricePoliciesManagement.controller.js';
import { createPricePoliciesManagementRouter } from './pricePoliciesManagement.routes.js';

const pricePoliciesManagementService = new PricePoliciesManagementService();
const pricePoliciesManagementController = new PricePoliciesManagementController({
  pricePoliciesManagementService
});

const pricePoliciesManagementRoutes = createPricePoliciesManagementRouter({
  controller: pricePoliciesManagementController
});

export default pricePoliciesManagementRoutes;
