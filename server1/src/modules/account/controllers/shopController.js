export class ShopController {
  constructor({ shopService }) {
    this.shopService = shopService;
  }

  getMyShop = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.shopService.getMyShop({ user_id: req.auth.user_id, seller_id });
    return res.json(result);
  };

  updateMyShop = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.shopService.updateMyShop({
      user_id: req.auth.user_id,
      seller_id,
      payload: req.body
    });

    return res.json(result);
  };

  updateMyShopStatus = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const result = await this.shopService.updateMyShopStatus({
      user_id: req.auth.user_id,
      seller_id,
      status: req.body.status || req.body.shop_status
    });

    return res.json(result);
  };
}
