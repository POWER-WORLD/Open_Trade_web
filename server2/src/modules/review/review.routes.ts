import { Router } from 'express';

import { requireAuth } from '../../middlewares/auth.middleware';
import {
  createReviewController,
  updateReviewController,
  deleteReviewController,
  getBuyerReviewsController,
  checkEligibilityController,
  voteReviewController,
  reportReviewController,
  getEntityReviewsController,
  getEntityRatingStatsController,
} from './review.controller';

export const reviewRouter = Router();

/* ---- Authenticated buyer routes ---- */
reviewRouter.post('/buyer/reviews', requireAuth, createReviewController);
reviewRouter.get('/buyer/reviews', requireAuth, getBuyerReviewsController);
reviewRouter.get('/buyer/reviews/eligibility', requireAuth, checkEligibilityController);
reviewRouter.put('/buyer/reviews/:review_id', requireAuth, updateReviewController);
reviewRouter.delete('/buyer/reviews/:review_id', requireAuth, deleteReviewController);
reviewRouter.post('/buyer/reviews/:review_id/vote', requireAuth, voteReviewController);
reviewRouter.post('/buyer/reviews/:review_id/report', requireAuth, reportReviewController);

/* ---- Public routes (no auth) ---- */
reviewRouter.get('/reviews/entity/:review_entity_type/:review_entity_id', getEntityReviewsController);
reviewRouter.get('/reviews/entity/:review_entity_type/:review_entity_id/stats', getEntityRatingStatsController);
