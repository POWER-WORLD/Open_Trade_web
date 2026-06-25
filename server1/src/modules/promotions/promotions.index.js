import { PromotionsService } from './promotions.service.js';
import { PromotionsController } from './promotions.controller.js';
import { createPromotionsRouter } from './promotions.routes.js';

const promotionsService = new PromotionsService();
const promotionsController = new PromotionsController({ promotionsService });

const promotionsRoutes = createPromotionsRouter({ controller: promotionsController });

export default promotionsRoutes;
