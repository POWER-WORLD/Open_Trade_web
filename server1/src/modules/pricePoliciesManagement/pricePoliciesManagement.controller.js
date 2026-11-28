export class PricePoliciesManagementController {
  constructor({ pricePoliciesManagementService }) {
    this.pricePoliciesManagementService = pricePoliciesManagementService;
  }

  getRows = async (req, res) => {
    const shop_id = req.auth.shop_id;

    const result = await this.pricePoliciesManagementService.getRows({
      shop_id,
      filters: {
        search: req.query.search,
        status: req.query.status,
        page: req.query.page,
        limit: req.query.limit
      }
    });

    return res.json(result);
  };

  upsertByServiceId = async (req, res) => {
    const seller_id = req.auth.seller_id;
    const shop_id = req.auth.shop_id;
    const service_id = req.params.service_id;

    const result = await this.pricePoliciesManagementService.upsertByServiceId({
      shop_id,
      seller_id,
      service_id,
      payload: req.body
    });

    return res.json(result);
  };
}
