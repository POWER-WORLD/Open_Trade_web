import mongoose from 'mongoose';
import { AppError } from '../../shared/base/AppError.js';
import { createReviewId } from '../../shared/utils/idGenerator.js';
import { ReviewsRatings } from './reviewsRatings.model.js';
import { escapeRegex } from '../../shared/utils/regexHelper.js';
import { dispatchSyncEvent } from '../../shared/utils/eventDispatcher.js';

const ALLOWED_TARGET_TYPES = ['shop', 'product', 'service', 'provider'];
const ALLOWED_STATUSES = ['published', 'hidden', 'flagged'];

const normalizeText = (value, fallback = '') => String(value ?? fallback).trim();

const toSafeInteger = (value, fallback = 0) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.trunc(parsed);
};

const toSafeNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return parsed;
};

const toBoolean = (value, fallback = undefined) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return fallback;
};

const buildIdentifierFilter = (reviewId) => {
  if (mongoose.Types.ObjectId.isValid(reviewId)) {
    return {
      $or: [
        { _id: reviewId },
        { review_id: reviewId }
      ]
    };
  }

  return { review_id: reviewId };
};

const hasResponseText = (review) => normalizeText(review?.response?.text).length > 0;

const buildRatingBreakdown = (reviews = []) => {
  const ratingBreakdown = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0
  };

  let totalRatingSum = 0;
  let respondedCount = 0;
  const statusCounts = {
    published: 0,
    hidden: 0,
    flagged: 0
  };

  reviews.forEach((review) => {
    const roundedRating = Math.round(toSafeNumber(review.rating, 0));
    if (ratingBreakdown[roundedRating] !== undefined) {
      ratingBreakdown[roundedRating] += 1;
    }

    totalRatingSum += toSafeNumber(review.rating, 0);

    if (hasResponseText(review)) {
      respondedCount += 1;
    }

    if (statusCounts[review.status] !== undefined) {
      statusCounts[review.status] += 1;
    }
  });

  const totalReviews = reviews.length;
  const averageRating = totalReviews > 0 ? Number((totalRatingSum / totalReviews).toFixed(2)) : 0;
  const pendingResponses = totalReviews - respondedCount;
  const responseRatePercent = totalReviews > 0
    ? Number(((respondedCount / totalReviews) * 100).toFixed(2))
    : 0;

  return {
    totalReviews,
    averageRating,
    respondedCount,
    pendingResponses,
    responseRatePercent,
    ratingBreakdown,
    statusCounts
  };
};

const sanitizeMetadata = (metadata) => {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }

  return metadata;
};

export class ReviewsRatingsService {
  async listReviews({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const targetType = normalizeText(filters.targetType).toLowerCase();
    const status = normalizeText(filters.status).toLowerCase();
    const targetId = normalizeText(filters.targetId);
    const search = normalizeText(filters.search);
    const rating = toSafeNumber(filters.rating, 0);
    const hasResponse = toBoolean(filters.hasResponse);

    const page = Math.max(1, toSafeInteger(filters.page, 1));
    const limit = Math.min(100, Math.max(1, toSafeInteger(filters.limit, 20)));
    const skip = (page - 1) * limit;

    const andFilters = [{ shopId }];

    if (targetType && ALLOWED_TARGET_TYPES.includes(targetType)) {
      andFilters.push({ targetType });
    }

    if (status && ALLOWED_STATUSES.includes(status)) {
      andFilters.push({ status });
    }

    if (targetId) {
      andFilters.push({ targetId });
    }

    if (rating >= 1 && rating <= 5) {
      andFilters.push({ rating });
    }

    if (hasResponse === true) {
      andFilters.push({ 'response.text': { $exists: true, $ne: '' } });
    }

    if (hasResponse === false) {
      andFilters.push({
        $or: [
          { 'response.text': { $exists: false } },
          { 'response.text': '' }
        ]
      });
    }

    if (search) {
      const escaped = escapeRegex(search);
      andFilters.push({
        $or: [
          { review_id: { $regex: escaped, $options: 'i' } },
          { targetId: { $regex: escaped, $options: 'i' } },
          { targetName: { $regex: escaped, $options: 'i' } },
          { reviewerName: { $regex: escaped, $options: 'i' } },
          { title: { $regex: escaped, $options: 'i' } },
          { comment: { $regex: escaped, $options: 'i' } },
          { 'response.text': { $regex: escaped, $options: 'i' } }
        ]
      });
    }

    const query = andFilters.length === 1 ? andFilters[0] : { $and: andFilters };

    const [reviews, total] = await Promise.all([
      ReviewsRatings.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      ReviewsRatings.countDocuments(query)
    ]);

    return {
      reviews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    };
  }

  async getReviewStats({ shopId, filters = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const targetType = normalizeText(filters.targetType).toLowerCase();
    const targetId = normalizeText(filters.targetId);

    const query = { shopId };

    if (targetType && ALLOWED_TARGET_TYPES.includes(targetType)) {
      query.targetType = targetType;
    }

    if (targetId) {
      query.targetId = targetId;
    }

    const reviews = await ReviewsRatings.find(query)
      .select('rating status response')
      .lean();

    return {
      stats: buildRatingBreakdown(reviews)
    };
  }

  async createReview({ shopId, sellerId, payload = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const targetType = normalizeText(payload.targetType).toLowerCase();
    if (!ALLOWED_TARGET_TYPES.includes(targetType)) {
      throw new AppError(400, 'targetType must be one of shop, product, service, provider');
    }

    const targetId = normalizeText(payload.targetId || (targetType === 'shop' || targetType === 'provider' ? shopId : ''));
    if (!targetId) {
      throw new AppError(400, 'targetId is required');
    }

    const rating = toSafeNumber(payload.rating, 0);
    if (rating < 1 || rating > 5) {
      throw new AppError(400, 'rating must be between 1 and 5');
    }

    const responseText = normalizeText(payload.responseText);
    const status = normalizeText(payload.status || 'published').toLowerCase();

    let review = null;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        review = await ReviewsRatings.create({
          review_id: createReviewId(),
          shopId,
          targetType,
          targetId,
          targetName: normalizeText(payload.targetName),
          reviewerId: normalizeText(payload.reviewerId),
          reviewerName: normalizeText(payload.reviewerName, 'Anonymous') || 'Anonymous',
          rating,
          title: normalizeText(payload.title),
          comment: normalizeText(payload.comment),
          status: ALLOWED_STATUSES.includes(status) ? status : 'published',
          verifiedPurchase: Boolean(payload.verifiedPurchase),
          helpfulCount: Math.max(0, toSafeInteger(payload.helpfulCount, 0)),
          response: responseText
            ? {
                text: responseText,
                respondedBy: normalizeText(sellerId),
                respondedAt: new Date()
              }
            : {
                text: '',
                respondedBy: '',
                respondedAt: null
              },
          metadata: sanitizeMetadata(payload.metadata)
        });
        break;
      } catch (error) {
        if (error?.code === 11000 && attempt < 3) {
          continue;
        }

        throw error;
      }
    }

    return {
      message: 'Review created successfully',
      review
    };
  }

  async getReviewById({ shopId, reviewId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const normalizedReviewId = normalizeText(reviewId);
    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    const review = await ReviewsRatings.findOne({
      shopId,
      ...buildIdentifierFilter(normalizedReviewId)
    });

    if (!review) {
      throw new AppError(404, 'Review not found');
    }

    if (!normalizeText(review.review_id)) {
      review.review_id = createReviewId();
      await review.save();
    }

    return {
      review
    };
  }

  async updateReview({ shopId, sellerId, reviewId, payload = {} }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const normalizedReviewId = normalizeText(reviewId);
    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    const review = await ReviewsRatings.findOne({
      shopId,
      ...buildIdentifierFilter(normalizedReviewId)
    });

    if (!review) {
      throw new AppError(404, 'Review not found');
    }

    if (payload.targetType !== undefined) {
      const nextTargetType = normalizeText(payload.targetType).toLowerCase();
      if (!ALLOWED_TARGET_TYPES.includes(nextTargetType)) {
        throw new AppError(400, 'targetType must be one of shop, product, service, provider');
      }
      review.targetType = nextTargetType;
    }

    if (payload.targetId !== undefined) {
      const nextTargetId = normalizeText(payload.targetId);
      if (!nextTargetId) {
        throw new AppError(400, 'targetId cannot be empty');
      }
      review.targetId = nextTargetId;
    }

    if (payload.targetName !== undefined) review.targetName = normalizeText(payload.targetName);
    if (payload.reviewerId !== undefined) review.reviewerId = normalizeText(payload.reviewerId);

    if (payload.reviewerName !== undefined) {
      review.reviewerName = normalizeText(payload.reviewerName, 'Anonymous') || 'Anonymous';
    }

    if (payload.rating !== undefined) {
      const nextRating = toSafeNumber(payload.rating, 0);
      if (nextRating < 1 || nextRating > 5) {
        throw new AppError(400, 'rating must be between 1 and 5');
      }
      review.rating = nextRating;
    }

    if (payload.title !== undefined) review.title = normalizeText(payload.title);
    if (payload.comment !== undefined) review.comment = normalizeText(payload.comment);

    if (payload.status !== undefined) {
      const nextStatus = normalizeText(payload.status).toLowerCase();
      if (!ALLOWED_STATUSES.includes(nextStatus)) {
        throw new AppError(400, 'status must be one of published, hidden, flagged');
      }
      review.status = nextStatus;
    }

    if (payload.verifiedPurchase !== undefined) {
      review.verifiedPurchase = Boolean(payload.verifiedPurchase);
    }

    if (payload.helpfulCount !== undefined) {
      review.helpfulCount = Math.max(0, toSafeInteger(payload.helpfulCount, 0));
    }

    if (payload.metadata !== undefined) {
      review.metadata = sanitizeMetadata(payload.metadata);
    }

    if (payload.clearResponse === true) {
      review.response = {
        text: '',
        respondedBy: '',
        respondedAt: null
      };
    }

    if (payload.responseText !== undefined && payload.clearResponse !== true) {
      const responseText = normalizeText(payload.responseText);
      review.response = {
        text: responseText,
        respondedBy: responseText ? normalizeText(sellerId) : '',
        respondedAt: responseText ? new Date() : null
      };
    }

    if (!normalizeText(review.review_id)) {
      review.review_id = createReviewId();
    }

    await review.save();
    dispatchSyncEvent('ReviewResponseUpdated', review.review_id);

    return {
      message: 'Review updated successfully',
      review
    };
  }

  async updateReviewStatus({ shopId, reviewId, status }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const normalizedReviewId = normalizeText(reviewId);
    const normalizedStatus = normalizeText(status).toLowerCase();

    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
      throw new AppError(400, 'status must be one of published, hidden, flagged');
    }

    const review = await ReviewsRatings.findOne({
      shopId,
      ...buildIdentifierFilter(normalizedReviewId)
    });

    if (!review) {
      throw new AppError(404, 'Review not found');
    }

    review.status = normalizedStatus;
    if (!normalizeText(review.review_id)) review.review_id = createReviewId();
    await review.save();
    dispatchSyncEvent('ReviewStatusUpdated', review.review_id);

    return {
      message: 'Review status updated successfully',
      review
    };
  }

  async upsertReviewResponse({ shopId, sellerId, reviewId, responseText, clearResponse = false }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const normalizedReviewId = normalizeText(reviewId);
    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    const review = await ReviewsRatings.findOne({
      shopId,
      ...buildIdentifierFilter(normalizedReviewId)
    });

    if (!review) {
      throw new AppError(404, 'Review not found');
    }

    if (clearResponse) {
      review.response = {
        text: '',
        respondedBy: '',
        respondedAt: null
      };
    } else {
      const normalizedResponseText = normalizeText(responseText);
      if (!normalizedResponseText) {
        throw new AppError(400, 'responseText is required');
      }

      review.response = {
        text: normalizedResponseText,
        respondedBy: normalizeText(sellerId),
        respondedAt: new Date()
      };
    }

    if (!normalizeText(review.review_id)) review.review_id = createReviewId();
    await review.save();
    dispatchSyncEvent('ReviewResponseUpdated', review.review_id);

    return {
      message: 'Review response updated successfully',
      review
    };
  }

  async deleteReview({ shopId, reviewId }) {
    if (!shopId) {
      throw new AppError(400, 'shopId is required');
    }

    const normalizedReviewId = normalizeText(reviewId);
    if (!normalizedReviewId) {
      throw new AppError(400, 'reviewId is required');
    }

    const review = await ReviewsRatings.findOneAndDelete({
      shopId,
      ...buildIdentifierFilter(normalizedReviewId)
    });

    if (!review) {
      throw new AppError(404, 'Review not found');
    }

    dispatchSyncEvent('ReviewDeleted', review.review_id);

    return {
      message: 'Review deleted successfully'
    };
  }
}