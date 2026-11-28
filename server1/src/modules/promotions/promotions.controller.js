export class PromotionsController {
  constructor({ promotionsService }) {
    this.promotionsService = promotionsService;
  }

  // ==========================================
  // COUPONS ACTIONS
  // ==========================================
  addCoupon = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;

    const result = await this.promotionsService.addCoupon({
      seller_id,
      shop_id,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getCoupons = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;

    const result = await this.promotionsService.getCoupons({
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

  updateCoupon = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const coupon_id = req.params.coupon_id;

    const result = await this.promotionsService.updateCoupon({
      shop_id,
      coupon_id,
      payload: req.body,
      seller_id
    });

    return res.json(result);
  };

  deleteCoupon = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const coupon_id = req.params.coupon_id;

    const result = await this.promotionsService.deleteCoupon({
      shop_id,
      coupon_id,
      seller_id
    });

    return res.json(result);
  };

  changeCouponStatus = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const coupon_id = req.params.coupon_id;

    const result = await this.promotionsService.changeCouponStatus({
      shop_id,
      coupon_id,
      status: req.body.coupon_status,
      seller_id
    });

    return res.json(result);
  };

  // ==========================================
  // OFFERS ACTIONS
  // ==========================================
  addOffer = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;

    const result = await this.promotionsService.addOffer({
      seller_id,
      shop_id,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getOffers = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;

    const result = await this.promotionsService.getOffers({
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

  updateOffer = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const offer_id = req.params.offer_id;

    const result = await this.promotionsService.updateOffer({
      shop_id,
      offer_id,
      payload: req.body,
      seller_id
    });

    return res.json(result);
  };

  deleteOffer = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const offer_id = req.params.offer_id;

    const result = await this.promotionsService.deleteOffer({
      shop_id,
      offer_id,
      seller_id
    });

    return res.json(result);
  };

  changeOfferStatus = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const offer_id = req.params.offer_id;

    const result = await this.promotionsService.changeOfferStatus({
      shop_id,
      offer_id,
      status: req.body.offer_status,
      seller_id
    });

    return res.json(result);
  };
}
