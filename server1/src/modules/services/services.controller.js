export class ServicesController {
  constructor({ servicesService }) {
    this.servicesService = servicesService;
  }

  addService = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId;

    const result = await this.servicesService.addService({
      sellerId,
      shopId,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getServices = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId;

    const result = await this.servicesService.getServices({
      sellerId,
      shopId,
      filters: {
        status: req.query.status,
        category: req.query.category,
        subcategory: req.query.subcategory,
        search: req.query.search
      }
    });

    return res.json(result);
  };

  getSingleService = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId;

    const result = await this.servicesService.getSingleService({
      sellerId,
      shopId,
      serviceId: req.params.serviceId
    });

    return res.json(result);
  };

  updateService = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId;

    const result = await this.servicesService.updateService({
      sellerId,
      shopId,
      serviceId: req.params.serviceId,
      payload: req.body
    });

    return res.json(result);
  };

  deleteService = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId;

    const result = await this.servicesService.deleteService({
      sellerId,
      shopId,
      serviceId: req.params.serviceId
    });

    return res.json(result);
  };

  changeServiceStatus = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId;

    const result = await this.servicesService.changeServiceStatus({
      sellerId,
      shopId,
      serviceId: req.params.serviceId,
      status: req.body.status
    });

    return res.json(result);
  };
}
