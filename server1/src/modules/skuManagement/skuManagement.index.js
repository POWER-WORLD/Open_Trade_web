import { SkuManagementService } from './skuManagement.service.js';
import { SkuManagementController } from './skuManagement.controller.js';
import { createSkuManagementRouter } from './skuManagement.routes.js';

const skuManagementService = new SkuManagementService();
const skuManagementController = new SkuManagementController({ skuManagementService });

const skuManagementRoutes = createSkuManagementRouter({ controller: skuManagementController });

export default skuManagementRoutes;
