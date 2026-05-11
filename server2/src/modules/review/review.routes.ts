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
reviewRouter.put('/buyer/reviews/:reviewId', requireAuth, updateReviewController);
reviewRouter.delete('/buyer/reviews/:reviewId', requireAuth, deleteReviewController);
reviewRouter.post('/buyer/reviews/:reviewId/vote', requireAuth, voteReviewController);
reviewRouter.post('/buyer/reviews/:reviewId/report', requireAuth, reportReviewController);

/* ---- Public routes (no auth) ---- */
reviewRouter.get('/reviews/entity/:entityType/:entityId', getEntityReviewsController);
reviewRouter.get('/reviews/entity/:entityType/:entityId/stats', getEntityRatingStatsController);
