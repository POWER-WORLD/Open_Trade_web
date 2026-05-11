import { PriceInventoryManagementService } from './priceInventoryManagement.service.js';
import { PriceInventoryManagementController } from './priceInventoryManagement.controller.js';
import { createPriceInventoryManagementRouter } from './priceInventoryManagement.routes.js';

const priceInventoryManagementService = new PriceInventoryManagementService();
const priceInventoryManagementController = new PriceInventoryManagementController({
  priceInventoryManagementService
});

const priceInventoryManagementRoutes = createPriceInventoryManagementRouter({
  controller: priceInventoryManagementController
});

export default priceInventoryManagementRoutes;
