export class ShopController {
  constructor({ shopService }) {
    this.shopService = shopService;
  }

  getMyShop = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.shopService.getMyShop({ userId: req.auth.user_id, sellerId });
    return res.json(result);
  };

  updateMyShop = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.shopService.updateMyShop({
      userId: req.auth.user_id,
      sellerId,
      payload: req.body
    });

    return res.json(result);
  };

  updateMyShopStatus = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const result = await this.shopService.updateMyShopStatus({
      userId: req.auth.user_id,
      sellerId,
      status: req.body.status || req.body.shop_status
    });

    return res.json(result);
  };
}
