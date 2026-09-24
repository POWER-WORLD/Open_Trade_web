import { SellerShop } from '../account/entities/SellerShopEntity.js';

export class ServicesController {
  constructor({ servicesService }) {
    this.servicesService = servicesService;
  }

  resolveProviderId = async (req, seller_id) => {
    if (req.auth?.shop_id) return req.auth.shop_id;
    if (req.query?.provider_id) return req.query.provider_id;
    if (req.query?.shop_id) return req.query.shop_id;
    if (req.body?.provider_id) return req.body.provider_id;
    if (req.body?.shop_id) return req.body.shop_id;
    if (req.headers?.['x-shop-id']) return req.headers['x-shop-id'];

    if (seller_id) {
      const shop = await SellerShop.findOne({
        $or: [{ seller_id }, { sellerId: seller_id }]
      }).lean();
      if (shop?.shop_id || shop?.shopId) {
        return shop.shop_id || shop.shopId;
      }
    }
    return null;
  };

  addService = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.addService({
      provider_id,
      payload: { ...req.body, seller_id }
    });

    return res.status(201).json(result);
  };

  getServices = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.getServices({
      seller_id,
      provider_id,
      filters: {
        status: req.query.service_status,
        category: req.query.service_category_id,
        subcategory: req.query.service_subcategory_id,
        search: req.query.search
      }
    });

    return res.json(result);
  };

  getSingleService = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.getSingleService({
      seller_id,
      provider_id,
      service_id: req.params.service_id
    });

    return res.json(result);
  };

  updateService = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.updateService({
      seller_id,
      provider_id,
      service_id: req.params.service_id,
      payload: req.body
    });

    return res.json(result);
  };

  deleteService = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.deleteService({
      seller_id,
      provider_id,
      service_id: req.params.service_id
    });

    return res.json(result);
  };

  changeServiceStatus = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.changeServiceStatus({
      seller_id,
      provider_id,
      service_id: req.params.service_id,
      service_status: req.body.service_status
    });

    return res.json(result);
  };
}
