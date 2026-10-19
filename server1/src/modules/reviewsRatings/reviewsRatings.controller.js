export class ReviewsRatingsController {
  constructor({ reviewsRatingsService }) {
    this.reviewsRatingsService = reviewsRatingsService;
  }

  listReviews = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;

    const result = await this.reviewsRatingsService.listReviews({
      shop_id,
      filters: {
        target_type: req.query.target_type,
        target_id: req.query.target_id,
        status: req.query.status,
        rating: req.query.rating,
        has_response: req.query.has_response,
        search: req.query.search,
        page: req.query.page,
        limit: req.query.limit
      }
    });

    return res.json(result);
  };

  getReviewStats = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;

    const result = await this.reviewsRatingsService.getReviewStats({
      shop_id,
      filters: {
        target_type: req.query.target_type,
        target_id: req.query.target_id
      }
    });

    return res.json(result);
  };

  createReview = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;

    const result = await this.reviewsRatingsService.createReview({
      shop_id,
      seller_id,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  getReviewById = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const review_id = req.params.review_id;

    const result = await this.reviewsRatingsService.getReviewById({
      shop_id,
      review_id
    });

    return res.json(result);
  };

  updateReview = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const review_id = req.params.review_id;

    const result = await this.reviewsRatingsService.updateReview({
      shop_id,
      seller_id,
      review_id,
      payload: req.body
    });

    return res.json(result);
  };

  updateReviewStatus = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const review_id = req.params.review_id;

    const result = await this.reviewsRatingsService.updateReviewStatus({
      shop_id,
      review_id,
      status: req.body.status
    });

    return res.json(result);
  };

  upsertReviewResponse = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const review_id = req.params.review_id;

    const result = await this.reviewsRatingsService.upsertReviewResponse({
      shop_id,
      seller_id,
      review_id,
      response_text: req.body.response_text,
      clear_response: req.body.clear_response
    });

    return res.json(result);
  };

  deleteReview = async (req, res) => {
    const seller_id = req.auth.seller_id || req.auth.user_id;
    const shop_id = req.auth.shop_id || seller_id;
    const review_id = req.params.review_id;

    const result = await this.reviewsRatingsService.deleteReview({
      shop_id,
      review_id
    });

    return res.json(result);
  };
}