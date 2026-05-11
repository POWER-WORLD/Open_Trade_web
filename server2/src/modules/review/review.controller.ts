import type { NextFunction, Request, Response } from 'express';

import { sendSuccess } from '../../utils/response';
import { AppError } from '../../utils/appError';
import { reviewService } from './review.service';
import {
  createReviewSchema,
  updateReviewSchema,
  reviewParamsSchema,
  entityParamsSchema,
  entityReviewsQuerySchema,
  buyerReviewsQuerySchema,
  voteSchema,
  reportSchema,
  eligibilityQuerySchema,
} from './review.schema';

function requireBuyerId(req: Request): string {
  const buyerId = req.auth?.buyerId;
  if (!buyerId) {
    throw new AppError(401, 'Authorization required.');
  }
  return buyerId;
}

/* ---- Create Review ---- */
export async function createReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyerId = requireBuyerId(req);
    const payload = createReviewSchema.parse(req.body);

    const review = await reviewService.createReview(buyerId, '', {
      entityType: payload.entityType,
      entityId: payload.entityId,
      shopId: payload.shopId,
      sellerId: payload.sellerId,
      orderId: payload.orderId,
      bookingId: payload.bookingId,
      rating: payload.rating,
      title: payload.title,
      reviewText: payload.reviewText,
      mediaUrls: payload.mediaUrls,
    });

    sendSuccess(res, 201, 'Review submitted successfully.', { review });
  } catch (error) {
    next(error);
  }
}

/* ---- Update Review ---- */
export async function updateReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyerId = requireBuyerId(req);
    const params = reviewParamsSchema.parse(req.params);
    const payload = updateReviewSchema.parse(req.body);

    const updateInput: { rating?: number; title?: string; reviewText?: string; mediaUrls?: string[] } = {};
    if (payload.rating !== undefined) updateInput.rating = payload.rating;
    if (payload.title !== undefined) updateInput.title = payload.title;
    if (payload.reviewText !== undefined) updateInput.reviewText = payload.reviewText;
    if (payload.mediaUrls !== undefined) updateInput.mediaUrls = payload.mediaUrls;

    const review = await reviewService.updateReview(buyerId, params.reviewId, updateInput);

    sendSuccess(res, 200, 'Review updated successfully.', { review });
  } catch (error) {
    next(error);
  }
}

/* ---- Delete Review ---- */
export async function deleteReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyerId = requireBuyerId(req);
    const params = reviewParamsSchema.parse(req.params);

    await reviewService.deleteReview(buyerId, params.reviewId);

    sendSuccess(res, 200, 'Review deleted successfully.', { deleted: true });
  } catch (error) {
    next(error);
  }
}

/* ---- Get Buyer's Own Reviews ---- */
export async function getBuyerReviewsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyerId = requireBuyerId(req);
    const query = buyerReviewsQuerySchema.parse(req.query);

    const options: { page: number; limit: number; entityType?: 'shop' | 'product' | 'service' | 'provider' } = {
      page: query.page,
      limit: query.limit,
    };
    if (query.entityType !== undefined) options.entityType = query.entityType;

    const result = await reviewService.getBuyerReviews(buyerId, options);

    sendSuccess(res, 200, 'Reviews fetched successfully.', result);
  } catch (error) {
    next(error);
  }
}

/* ---- Check Eligibility ---- */
export async function checkEligibilityController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyerId = requireBuyerId(req);
    const query = eligibilityQuerySchema.parse(req.query);

    const result = await reviewService.checkEligibility(
      buyerId,
      query.entityType,
      query.entityId,
    );

    sendSuccess(res, 200, 'Eligibility checked.', result);
  } catch (error) {
    next(error);
  }
}

/* ---- Vote on Review ---- */
export async function voteReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyerId = requireBuyerId(req);
    const params = reviewParamsSchema.parse(req.params);
    const payload = voteSchema.parse(req.body);

    const result = await reviewService.voteReview(
      buyerId,
      params.reviewId,
      payload.voteType,
    );

    sendSuccess(res, 200, 'Vote recorded.', result);
  } catch (error) {
    next(error);
  }
}

/* ---- Report Review ---- */
export async function reportReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyerId = requireBuyerId(req);
    const params = reviewParamsSchema.parse(req.params);
    const payload = reportSchema.parse(req.body);

    const result = await reviewService.reportReview(
      buyerId,
      params.reviewId,
      payload.reason,
      payload.details,
    );

    sendSuccess(res, 200, 'Report submitted.', result);
  } catch (error) {
    next(error);
  }
}

/* ---- Get Public Entity Reviews ---- */
export async function getEntityReviewsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = entityParamsSchema.parse(req.params);
    const query = entityReviewsQuerySchema.parse(req.query);

    const entityOpts: { page: number; limit: number; sort: string; rating?: number } = {
      page: query.page,
      limit: query.limit,
      sort: query.sort,
    };
    if (query.rating !== undefined) entityOpts.rating = query.rating;

    const result = await reviewService.getEntityReviews(
      params.entityType,
      params.entityId,
      entityOpts,
    );

    sendSuccess(res, 200, 'Entity reviews fetched.', result);
  } catch (error) {
    next(error);
  }
}

/* ---- Get Entity Rating Stats ---- */
export async function getEntityRatingStatsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = entityParamsSchema.parse(req.params);

    const stats = await reviewService.getEntityRatingStats(
      params.entityType,
      params.entityId,
    );

    sendSuccess(res, 200, 'Rating stats fetched.', { stats });
  } catch (error) {
    next(error);
  }
}
