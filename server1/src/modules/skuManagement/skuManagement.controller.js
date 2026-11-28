export class SkuManagementController {
  constructor({ skuManagementService }) {
    this.skuManagementService = skuManagementService;
  }

  getRows = async (req, res) => {
    const shop_id = req.auth.shop_id;

    const result = await this.skuManagementService.getRows({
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

  upsertByProductId = async (req, res) => {
    const seller_id = req.auth.seller_id ?? req.auth.user_id;
    const shop_id = req.auth.shop_id;

    const result = await this.skuManagementService.upsertByProductId({
      shop_id,
      seller_id,
      product_id: req.params.product_id,
      payload: req.body
    });

    return res.json(result);
  };
}
