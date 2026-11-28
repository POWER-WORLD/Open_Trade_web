export class PriceInventoryManagementController {
  constructor({ priceInventoryManagementService }) {
    this.priceInventoryManagementService = priceInventoryManagementService;
  }

  getRows = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;

    const result = await this.priceInventoryManagementService.getRows({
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
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const product_id = req.params.product_id;

    const result = await this.priceInventoryManagementService.upsertByProductId({
      shop_id,
      seller_id,
      product_id,
      payload: req.body
    });

    return res.json(result);
  };
}
