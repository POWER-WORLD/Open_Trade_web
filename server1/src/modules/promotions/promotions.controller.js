export class PromotionsController {
  constructor({ promotionsService }) {
    this.promotionsService = promotionsService;
  }

  // ==========================================
  // COUPONS ACTIONS
  // ==========================================
  addCoupon = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.addCoupon({
      sellerId,
      shopId,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getCoupons = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.getCoupons({
      shopId,
      filters: {
        search: req.query.search,
        status: req.query.status
      }
    });

    return res.json(result);
  };

  updateCoupon = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.updateCoupon({
      shopId,
      couponId: req.params.couponId,
      payload: req.body,
      sellerId
    });

    return res.json(result);
  };

  deleteCoupon = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.deleteCoupon({
      shopId,
      couponId: req.params.couponId,
      sellerId
    });

    return res.json(result);
  };

  changeCouponStatus = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.changeCouponStatus({
      shopId,
      couponId: req.params.couponId,
      status: req.body.coupon_status,
      sellerId
    });

    return res.json(result);
  };

  // ==========================================
  // OFFERS ACTIONS
  // ==========================================
  addOffer = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.addOffer({
      sellerId,
      shopId,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getOffers = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.getOffers({
      shopId,
      filters: {
        search: req.query.search,
        status: req.query.status
      }
    });

    return res.json(result);
  };

  updateOffer = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.updateOffer({
      shopId,
      offerId: req.params.offerId,
      payload: req.body,
      sellerId
    });

    return res.json(result);
  };

  deleteOffer = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.deleteOffer({
      shopId,
      offerId: req.params.offerId,
      sellerId
    });

    return res.json(result);
  };

  changeOfferStatus = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.promotionsService.changeOfferStatus({
      shopId,
      offerId: req.params.offerId,
      status: req.body.offer_status,
      sellerId
    });

    return res.json(result);
  };
}
