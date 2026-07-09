import { ShippingService } from './shipping.service.js';
import { ShippingController } from './shipping.controller.js';
import { createShippingRouter } from './shipping.routes.js';

const shippingService = new ShippingService();
const shippingController = new ShippingController({ shippingService });

const shippingRoutes = createShippingRouter({ controller: shippingController });

export default shippingRoutes;
