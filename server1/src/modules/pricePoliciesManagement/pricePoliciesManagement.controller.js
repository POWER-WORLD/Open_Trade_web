export class PricePoliciesManagementController {
  constructor({ pricePoliciesManagementService }) {
    this.pricePoliciesManagementService = pricePoliciesManagementService;
  }

  getRows = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.pricePoliciesManagementService.getRows({
      shopId,
      filters: {
        search: req.query.search,
        status: req.query.status
      }
    });

    return res.json(result);
  };

  upsertByServiceId = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.pricePoliciesManagementService.upsertByServiceId({
      shopId,
      sellerId,
      serviceId: req.params.serviceId,
      payload: req.body
    });

    return res.json(result);
  };
}
