export class ReviewsRatingsController {
  constructor({ reviewsRatingsService }) {
    this.reviewsRatingsService = reviewsRatingsService;
  }

  listReviews = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.reviewsRatingsService.listReviews({
      shopId,
      filters: {
        targetType: req.query.targetType,
        targetId: req.query.targetId,
        status: req.query.status,
        rating: req.query.rating,
        hasResponse: req.query.hasResponse,
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit
      }
    });

    return res.json(result);
  };

  getReviewStats = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.reviewsRatingsService.getReviewStats({
      shopId,
      filters: {
        targetType: req.query.targetType,
        targetId: req.query.targetId
      }
    });

    return res.json(result);
  };

  createReview = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.reviewsRatingsService.createReview({
      shopId,
      sellerId,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getReviewById = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.reviewsRatingsService.getReviewById({
      shopId,
      reviewId: req.params.reviewId
    });

    return res.json(result);
  };

  updateReview = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.reviewsRatingsService.updateReview({
      shopId,
      sellerId,
      reviewId: req.params.reviewId,
      payload: req.body
    });

    return res.json(result);
  };

  updateReviewStatus = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.reviewsRatingsService.updateReviewStatus({
      shopId,
      reviewId: req.params.reviewId,
      status: req.body.status
    });

    return res.json(result);
  };

  upsertReviewResponse = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.reviewsRatingsService.upsertReviewResponse({
      shopId,
      sellerId,
      reviewId: req.params.reviewId,
      responseText: req.body.responseText,
      clearResponse: req.body.clearResponse
    });

    return res.json(result);
  };

  deleteReview = async (req, res) => {
    const sellerId = req.auth.seller_id || req.auth.user_id;
    const shopId = req.auth.shop_id || req.auth.shopId || sellerId;

    const result = await this.reviewsRatingsService.deleteReview({
      shopId,
      reviewId: req.params.reviewId
    });

    return res.json(result);
  };
}