import { ReviewsRatingsService } from './reviewsRatings.service.js';
import { ReviewsRatingsController } from './reviewsRatings.controller.js';
import { createReviewsRatingsRouter } from './reviewsRatings.routes.js';

const reviewsRatingsService = new ReviewsRatingsService();
const reviewsRatingsController = new ReviewsRatingsController({
  reviewsRatingsService
});

const reviewsRatingsRoutes = createReviewsRatingsRouter({
  controller: reviewsRatingsController
});

export default reviewsRatingsRoutes;