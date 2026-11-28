import { SellerShop } from '../account/entities/SellerShopEntity.js';
import { resolveAuthorizedShopId, sendWithETag } from '../../utils/apiHelpers.js';

export class ServicesController {
  constructor({ servicesService }) {
    this.servicesService = servicesService;
  }

  resolveProviderId = async (req, seller_id) => {
    const requestedShopId =
      req.query?.provider_id ||
      req.query?.shop_id ||
      req.body?.provider_id ||
      req.body?.shop_id ||
      req.headers?.['x-shop-id'] ||
      null;

    return resolveAuthorizedShopId({
      auth: req.auth,
      requestedShopId,
      lookupShopBySellerId: async (sid) => {
        const shop = await SellerShop.findOne({ seller_id: sid }).select('shop_id').lean();
        return shop?.shop_id || null;
      }
    });
  };

  addService = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.addService({
      provider_id,
      payload: { ...req.body, seller_id }
    });

    return res.status(201).json(result);
  };

  getServices = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.getServices({
      seller_id,
      provider_id,
      filters: {
        status: req.query.service_status,
        category: req.query.service_category_id,
        subcategory: req.query.service_subcategory_id,
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit
      }
    });

    return sendWithETag(req, res, result, { maxAge: 0 });
  };

  getSingleService = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.getSingleService({
      seller_id,
      provider_id,
      service_id: req.params.service_id
    });

    return sendWithETag(req, res, result, { maxAge: 0 });
  };

  updateService = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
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
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const provider_id = await this.resolveProviderId(req, seller_id);

    const result = await this.servicesService.deleteService({
      seller_id,
      provider_id,
      service_id: req.params.service_id
    });

    return res.json(result);
  };

  changeServiceStatus = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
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
