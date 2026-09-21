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
  const buyer_id = req.auth?.buyer_id;
  if (!buyer_id) {
    throw new AppError(401, 'Authorization required.');
  }
  return buyer_id;
}

/* ---- Create Review ---- */
export async function createReviewController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyer_id = requireBuyerId(req);
    const payload = createReviewSchema.parse(req.body);

    const review = await reviewService.createReview(buyer_id, '', {
      review_entity_type: payload.review_entity_type,
      review_entity_id: payload.review_entity_id,
      shop_id: payload.shop_id,
      seller_id: payload.seller_id,
      order_id: payload.order_id,
      booking_id: payload.booking_id,
      review_rating: payload.review_rating,
      review_title: payload.review_title,
      review_description: payload.review_description,
      review_images: payload.review_images,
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
    const buyer_id = requireBuyerId(req);
    const params = reviewParamsSchema.parse(req.params);
    const payload = updateReviewSchema.parse(req.body);

    const updateInput: {
      review_rating?: number;
      review_title?: string;
      review_description?: string;
      review_images?: string[];
    } = {};
    if (payload.review_rating !== undefined) updateInput.review_rating = payload.review_rating;
    if (payload.review_title !== undefined) updateInput.review_title = payload.review_title;
    if (payload.review_description !== undefined) updateInput.review_description = payload.review_description;
    if (payload.review_images !== undefined) updateInput.review_images = payload.review_images;

    const review = await reviewService.updateReview(buyer_id, params.review_id, updateInput);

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
    const buyer_id = requireBuyerId(req);
    const params = reviewParamsSchema.parse(req.params);

    await reviewService.deleteReview(buyer_id, params.review_id);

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
    const buyer_id = requireBuyerId(req);
    const query = buyerReviewsQuerySchema.parse(req.query);

    const options: {
      page: number;
      limit: number;
      review_entity_type?: 'product' | 'service' | 'shop' | 'provider';
    } = {
      page: query.page,
      limit: query.limit,
    };
    if (query.review_entity_type) {
      options.review_entity_type = query.review_entity_type;
    }

    const result = await reviewService.getBuyerReviews(buyer_id, options);

    sendSuccess(res, 200, 'Buyer reviews fetched successfully.', result);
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

    const options: {
      page: number;
      limit: number;
      sort: string;
      review_rating?: number;
    } = {
      page: query.page,
      limit: query.limit,
      sort: query.sort,
    };
    if (query.review_rating !== undefined) {
      options.review_rating = query.review_rating;
    }

    const result = await reviewService.getEntityReviews(
      params.review_entity_type,
      params.review_entity_id,
      options,
    );

    sendSuccess(res, 200, 'Reviews fetched successfully.', result);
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
      params.review_entity_type,
      params.review_entity_id,
    );

    sendSuccess(res, 200, 'Rating stats fetched successfully.', stats);
  } catch (error) {
    next(error);
  }
}

/* ---- Check Review Eligibility ---- */
export async function checkEligibilityController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const buyer_id = requireBuyerId(req);
    const query = eligibilityQuerySchema.parse(req.query);

    const eligibility = await reviewService.checkEligibility(
      buyer_id,
      query.review_entity_type,
      query.review_entity_id,
    );

    sendSuccess(res, 200, 'Eligibility checked successfully.', eligibility);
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
    const buyer_id = requireBuyerId(req);
    const params = reviewParamsSchema.parse(req.params);
    const payload = voteSchema.parse(req.body);

    const result = await reviewService.voteReview(buyer_id, params.review_id, payload.review_vote_type);

    sendSuccess(res, 200, 'Vote recorded successfully.', result);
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
    const buyer_id = requireBuyerId(req);
    const params = reviewParamsSchema.parse(req.params);
    const payload = reportSchema.parse(req.body);

    const result = await reviewService.reportReview(
      buyer_id,
      params.review_id,
      payload.reason,
      payload.details,
    );

    sendSuccess(res, 200, 'Report submitted successfully.', result);
  } catch (error) {
    next(error);
  }
}
