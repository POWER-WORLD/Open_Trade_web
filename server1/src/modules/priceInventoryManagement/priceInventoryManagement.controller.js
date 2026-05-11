export class PriceInventoryManagementController {
  constructor({ priceInventoryManagementService }) {
    this.priceInventoryManagementService = priceInventoryManagementService;
  }

  getRows = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.priceInventoryManagementService.getRows({
      shopId,
      filters: {
        search: req.query.search,
        status: req.query.status
      }
    });

    return res.json(result);
  };

  upsertByProductId = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.priceInventoryManagementService.upsertByProductId({
      shopId,
      sellerId,
      productId: req.params.productId,
      payload: req.body
    });

    return res.json(result);
  };
}
