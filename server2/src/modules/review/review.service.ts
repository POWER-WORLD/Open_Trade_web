import mongoose from 'mongoose';
import crypto from 'node:crypto';

import { prisma } from '../../config/db';
import { AppError } from '../../utils/appError';
import { marketplaceService } from '../marketplace/marketplace.service';
import type { EntityType } from './review.schema';
import { dispatchReviewSyncEvent } from '../../utils/reviewSyncDispatcher';

/* ------------------------------------------------------------------ */
/*  Review Schemas & Models                                           */
/* ------------------------------------------------------------------ */

const reviewResponseSchema = new mongoose.Schema(
  {
    text: { type: String, default: '', trim: true },
    responded_by: { type: String, default: '', trim: true },
    responded_at: { type: Date, default: null },
  },
  { _id: false },
);

const reviewSchema = new mongoose.Schema(
  {
    review_id: { type: String, required: true, trim: true },
    shop_id: { type: String, required: true, trim: true, index: true },
    seller_id: { type: String, default: '', trim: true },
    product_id: { type: String, default: '', trim: true },
    service_id: { type: String, default: '', trim: true },
    review_entity_type: {
      type: String,
      required: true,
      enum: ['shop', 'product', 'service', 'provider'],
      index: true,
    },
    review_entity_id: { type: String, required: true, trim: true, index: true },
    buyer_id: { type: String, default: '', trim: true, index: true },
    reviewer_id: { type: String, default: '', trim: true },
    reviewer_name: { type: String, default: 'Anonymous', trim: true },
    order_id: { type: String, default: '', trim: true },
    booking_id: { type: String, default: '', trim: true },
    review_rating: { type: Number, required: true, min: 1, max: 5, index: true },
    review_title: { type: String, default: '', trim: true },
    review_description: { type: String, default: '', trim: true },
    review_images: { type: [String], default: [] },
    review_status: {
      type: String,
      enum: ['published', 'hidden', 'flagged', 'deleted'],
      default: 'published',
      index: true,
    },
    is_verified_purchase: { type: Boolean, default: false },
    is_edited: { type: Boolean, default: false },
    helpful_count: { type: Number, default: 0, min: 0 },
    unhelpful_count: { type: Number, default: 0, min: 0 },
    response: { type: reviewResponseSchema, default: () => ({}) },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'reviews',
  },
);

reviewSchema.index({ review_id: 1 }, { unique: true, sparse: true });
reviewSchema.index({ buyer_id: 1, review_entity_type: 1, review_entity_id: 1 });
reviewSchema.index({ review_entity_type: 1, review_entity_id: 1, review_status: 1, createdAt: -1 });
reviewSchema.index({ shop_id: 1, review_entity_type: 1, review_entity_id: 1, createdAt: -1 });

/* Vote tracking */
const reviewVoteSchema = new mongoose.Schema(
  {
    review_id: { type: String, required: true, trim: true, index: true },
    buyer_id: { type: String, required: true, trim: true },
    review_vote_type: { type: String, required: true, enum: ['helpful', 'unhelpful'] },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'review_votes',
  },
);

reviewVoteSchema.index({ review_id: 1, buyer_id: 1 }, { unique: true });

/* Report tracking */
const reviewReportSchema = new mongoose.Schema(
  {
    review_id: { type: String, required: true, trim: true, index: true },
    buyer_id: { type: String, required: true, trim: true },
    reason: { type: String, required: true, enum: ['spam', 'inappropriate', 'fake', 'other'] },
    details: { type: String, default: '', trim: true },
    status: { type: String, default: 'pending', enum: ['pending', 'reviewed', 'dismissed'] },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'review_reports',
  },
);

reviewReportSchema.index({ review_id: 1, buyer_id: 1 }, { unique: true });

/* ------------------------------------------------------------------ */
/*  Model cache for the local connection                              */
/* ------------------------------------------------------------------ */

let ReviewModel: mongoose.Model<any> | null = null;
let ReviewVoteModel: mongoose.Model<any> | null = null;
let ReviewReportModel: mongoose.Model<any> | null = null;

async function getReviewModel() {
  if (ReviewModel) return ReviewModel;
  ReviewModel = mongoose.models.ReviewsRatings || mongoose.model('ReviewsRatings', reviewSchema);
  return ReviewModel;
}

async function getReviewVoteModel() {
  if (ReviewVoteModel) return ReviewVoteModel;
  ReviewVoteModel = mongoose.models.ReviewVote || mongoose.model('ReviewVote', reviewVoteSchema);
  return ReviewVoteModel;
}

async function getReviewReportModel() {
  if (ReviewReportModel) return ReviewReportModel;
  ReviewReportModel = mongoose.models.ReviewReport || mongoose.model('ReviewReport', reviewReportSchema);
  return ReviewReportModel;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function generateReviewId(): string {
  const segment = crypto.randomBytes(4).toString('hex').toUpperCase();
  const ts = Date.now().toString().slice(-6);
  return `REV-${ts}-${segment}`;
}

const SORT_MAP: Record<string, Record<string, 1 | -1>> = {
  latest: { createdAt: -1 },
  highest: { review_rating: -1, createdAt: -1 },
  lowest: { review_rating: 1, createdAt: -1 },
  helpful: { helpful_count: -1, createdAt: -1 },
};

async function hasEligibleCompletion(buyer_id: string, entity_type: EntityType, entity_id: string) {
  if (entity_type === 'product') {
    const order = await prisma.order.findFirst({
      where: {
        buyer_id,
        OR: [{ order_status: 'delivered' }, { order_shipping_status: 'delivered' }],
        order_items: {
          some: {
            product_id: entity_id,
          },
        },
      },
      select: { order_id: true },
    });

    return Boolean(order);
  }

  if (entity_type === 'shop') {
    const deliveredFilter = {
      buyer_id,
      OR: [{ order_status: 'delivered' }, { order_shipping_status: 'delivered' }],
    };

    const orderByShop = await prisma.order.findFirst({
      where: {
        ...deliveredFilter,
        shop_id: entity_id,
      },
      select: { order_id: true },
    });

    if (orderByShop) {
      return true;
    }

    const aliases = await marketplaceService.getShopSellerAliases(entity_id);
    const sellerId = aliases.seller_id;

    if (!sellerId) {
      return false;
    }

    const orderBySeller = await prisma.order.findFirst({
      where: {
        ...deliveredFilter,
        seller_id: sellerId,
      },
      select: { order_id: true },
    });

    return Boolean(orderBySeller);
  }

  if (entity_type === 'service') {
    const booking = await prisma.booking.findFirst({
      where: {
        buyer_id,
        service_id: entity_id,
        OR: [{ status: 'completed' }, { completion_status: 'completed' }],
      },
      select: { booking_id: true },
    });

    return Boolean(booking);
  }

  if (entity_type === 'provider') {
    const booking = await prisma.booking.findFirst({
      where: {
        buyer_id,
        provider_id: entity_id,
        OR: [{ status: 'completed' }, { completion_status: 'completed' }],
      },
      select: { booking_id: true },
    });

    return Boolean(booking);
  }

  return false;
}

/* ------------------------------------------------------------------ */
/*  Service                                                           */
/* ------------------------------------------------------------------ */

export const reviewService = {
  /* ---- Create Review ---- */
  async createReview(
    buyer_id: string,
    reviewer_name: string,
    input: {
      review_entity_type: EntityType;
      review_entity_id: string;
      shop_id: string;
      seller_id?: string;
      order_id?: string;
      booking_id?: string;
      review_rating: number;
      review_title?: string;
      review_description?: string;
      review_images?: string[];
    },
  ) {
    const Review = await getReviewModel();

    const [eligible, existingReview] = await Promise.all([
      hasEligibleCompletion(buyer_id, input.review_entity_type, input.review_entity_id),
      Review.findOne({
        buyer_id,
        review_entity_type: input.review_entity_type,
        review_entity_id: input.review_entity_id,
        review_status: { $ne: 'deleted' },
      }).lean(),
    ]);

    if (!eligible) {
      throw new AppError(403, 'Complete your order or booking before reviewing.');
    }

    if (existingReview) {
      throw new AppError(409, 'You have already reviewed this item.');
    }

    const resolvedShopId = input.shop_id || (input.review_entity_type === 'shop' ? input.review_entity_id : '');

    const reviewDoc = await Review.create({
      review_id: generateReviewId(),
      shop_id: resolvedShopId,
      seller_id: input.seller_id || '',
      product_id: input.review_entity_type === 'product' ? input.review_entity_id : '',
      service_id: input.review_entity_type === 'service' ? input.review_entity_id : '',
      review_entity_type: input.review_entity_type,
      review_entity_id: input.review_entity_id,
      buyer_id,
      reviewer_id: buyer_id,
      reviewer_name: reviewer_name || 'Anonymous',
      order_id: input.order_id || '',
      booking_id: input.booking_id || '',
      review_rating: input.review_rating,
      review_title: input.review_title || '',
      review_description: input.review_description || '',
      review_images: input.review_images || [],
      review_status: 'published',
      is_verified_purchase: true,
      is_edited: false,
      helpful_count: 0,
      unhelpful_count: 0,
      response: { text: '', responded_by: '', responded_at: null },
      metadata: {},
    });

    const result = reviewDoc.toObject();
    await marketplaceService.syncReview(result.review_id);
    dispatchReviewSyncEvent('ReviewCreated', result.review_id, { reviewDoc: result });
    return result;
  },

  /* ---- Update Review ---- */
  async updateReview(
    buyer_id: string,
    review_id: string,
    input: {
      review_rating?: number;
      review_title?: string;
      review_description?: string;
      review_images?: string[];
    },
  ) {
    const Review = await getReviewModel();

    const review = await Review.findOne({
      review_id,
      review_status: { $ne: 'deleted' },
    });

    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    if (review.buyer_id !== buyer_id) {
      throw new AppError(403, 'You can only edit your own reviews.');
    }

    if (input.review_rating !== undefined) review.review_rating = input.review_rating;
    if (input.review_title !== undefined) review.review_title = input.review_title;
    if (input.review_description !== undefined) review.review_description = input.review_description;
    if (input.review_images !== undefined) review.review_images = input.review_images;
    review.is_edited = true;

    await review.save();
    const result = review.toObject();
    await marketplaceService.syncReview(result.review_id);
    dispatchReviewSyncEvent('ReviewUpdated', result.review_id, { reviewDoc: result });
    return result;
  },

  /* ---- Delete Review (soft) ---- */
  async deleteReview(buyer_id: string, review_id: string) {
    const Review = await getReviewModel();

    const review = await Review.findOne({
      review_id,
      review_status: { $ne: 'deleted' },
    });

    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    if (review.buyer_id !== buyer_id) {
      throw new AppError(403, 'You can only delete your own reviews.');
    }

    review.review_status = 'deleted';
    await review.save();
    await marketplaceService.syncReview(review_id);
    dispatchReviewSyncEvent('ReviewDeleted', review_id, null);
  },

  /* ---- Get Buyer's Own Reviews ---- */
  async getBuyerReviews(
    buyer_id: string,
    options: { page: number; limit: number; review_entity_type?: EntityType },
  ) {
    const Review = await getReviewModel();

    const filter: Record<string, any> = {
      buyer_id,
      review_status: { $ne: 'deleted' },
    };

    if (options.review_entity_type) {
      filter.review_entity_type = options.review_entity_type;
    }

    const skip = (options.page - 1) * options.limit;

    const [reviews, total] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(options.limit).lean(),
      Review.countDocuments(filter),
    ]);

    return {
      reviews,
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  },

  /* ---- Get Public Entity Reviews ---- */
  async getEntityReviews(
    review_entity_type: EntityType,
    review_entity_id: string,
    options: { page: number; limit: number; sort: string; review_rating?: number },
  ) {
    const Review = await getReviewModel();
    const type = String(review_entity_type || '').toLowerCase();
    const id = String(review_entity_id || '').trim();

    const matchConds: any[] = [
      {
        $or: [
          { review_status: 'published' },
          { status: 'published' },
          { $and: [{ review_status: { $exists: false } }, { status: { $exists: false } }] },
        ],
      },
      {
        $or: [
          { review_entity_type: type, review_entity_id: id },
          { review_entity_type: type, review_entity_id: id.toLowerCase() },
          { targetType: type, targetId: id },
          { targetType: type, targetId: id.toLowerCase() },
          ...(type === 'shop' ? [{ shop_id: id }, { shop_id: id.toLowerCase() }] : []),
          ...(type === 'product' ? [{ product_id: id }, { product_id: id.toLowerCase() }] : []),
          ...(type === 'service' ? [{ service_id: id }, { service_id: id.toLowerCase() }] : []),
          ...(type === 'provider' ? [{ provider_id: id }, { shop_id: id }] : []),
        ],
      },
    ];

    if (options.review_rating) {
      matchConds.push({
        $or: [
          { review_rating: options.review_rating },
          { rating: options.review_rating },
        ],
      });
    }

    const filter = { $and: matchConds };
    const skip = (options.page - 1) * options.limit;
    const sortSpec = SORT_MAP[options.sort] || SORT_MAP.latest;

    const [reviews, total] = await Promise.all([
      Review.find(filter).sort(sortSpec).skip(skip).limit(options.limit).lean(),
      Review.countDocuments(filter),
    ]);

    return {
      reviews,
      pagination: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  },

  /* ---- Get Entity Rating Stats ---- */
  async getEntityRatingStats(review_entity_type: EntityType, review_entity_id: string) {
    const Review = await getReviewModel();
    const type = String(review_entity_type || '').toLowerCase();
    const id = String(review_entity_id || '').trim();

    const filter: Record<string, any> = {
      $and: [
        {
          $or: [
            { review_status: 'published' },
            { status: 'published' },
            { $and: [{ review_status: { $exists: false } }, { status: { $exists: false } }] },
          ],
        },
        {
          $or: [
            { review_entity_type: type, review_entity_id: id },
            { review_entity_type: type, review_entity_id: id.toLowerCase() },
            { targetType: type, targetId: id },
            { targetType: type, targetId: id.toLowerCase() },
            ...(type === 'shop' ? [{ shop_id: id }, { shop_id: id.toLowerCase() }] : []),
            ...(type === 'product' ? [{ product_id: id }, { product_id: id.toLowerCase() }] : []),
            ...(type === 'service' ? [{ service_id: id }, { service_id: id.toLowerCase() }] : []),
            ...(type === 'provider' ? [{ provider_id: id }, { shop_id: id }] : []),
          ],
        },
      ],
    };

    const statsRows = await Review.aggregate<{
      _id: number;
      count: number;
      sum: number;
    }>([
      { $match: filter },
      {
        $project: {
          numericRating: {
            $toDouble: { $ifNull: ['$review_rating', '$rating'] },
          },
        },
      },
      {
        $match: {
          numericRating: { $gt: 0 },
        },
      },
      {
        $group: {
          _id: { $round: ['$numericRating', 0] },
          count: { $sum: 1 },
          sum: { $sum: '$numericRating' },
        },
      },
    ]);

    const breakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    let totalReviews = 0;

    for (const row of statsRows) {
      const bucket = Number(row._id);
      const count = Number(row.count) || 0;
      const rowSum = Number(row.sum) || 0;
      if (bucket >= 1 && bucket <= 5) {
        breakdown[bucket] = (breakdown[bucket] ?? 0) + count;
      }
      totalReviews += count;
      sum += rowSum;
    }

    const averageRating = totalReviews > 0 ? Number((sum / totalReviews).toFixed(2)) : 0;

    return {
      average_rating: averageRating,
      averageRating,
      total_reviews: totalReviews,
      totalReviews,
      rating_breakdown: breakdown,
      ratingBreakdown: breakdown,
    };
  },

  /* ---- Check Eligibility ---- */
  async checkEligibility(buyer_id: string, review_entity_type: EntityType, review_entity_id: string) {
    const Review = await getReviewModel();

    const [existing, eligible] = await Promise.all([
      Review.findOne({
        buyer_id,
        review_entity_type,
        review_entity_id,
        review_status: { $ne: 'deleted' },
      }).lean(),
      hasEligibleCompletion(buyer_id, review_entity_type, review_entity_id),
    ]);

    if (existing) {
      return {
        can_review: false,
        existing_review_id: (existing as any).review_id || null,
        eligibility_reason: 'already_reviewed',
      };
    }

    if (!eligible) {
      return {
        can_review: false,
        existing_review_id: null,
        eligibility_reason: 'not_completed',
      };
    }

    return {
      can_review: true,
      existing_review_id: null,
      eligibility_reason: 'eligible',
    };
  },

  /* ---- Vote on Review ---- */
  async voteReview(buyer_id: string, review_id: string, review_vote_type: 'helpful' | 'unhelpful') {
    const Review = await getReviewModel();
    const Vote = await getReviewVoteModel();

    const review = await Review.findOne({ review_id, review_status: 'published' });
    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    if (review.buyer_id === buyer_id) {
      throw new AppError(400, 'You cannot vote on your own review.');
    }

    const existingVote = await Vote.findOne({ review_id, buyer_id });

    if (existingVote) {
      if (existingVote.review_vote_type === review_vote_type) {
        await Vote.deleteOne({ _id: existingVote._id });
        if (review_vote_type === 'helpful') {
          review.helpful_count = Math.max(0, (review.helpful_count || 0) - 1);
        } else {
          review.unhelpful_count = Math.max(0, (review.unhelpful_count || 0) - 1);
        }
        await review.save();
        return { action: 'removed', review_vote_type };
      }

      const oldType = existingVote.review_vote_type;
      existingVote.review_vote_type = review_vote_type;
      await existingVote.save();

      if (oldType === 'helpful') {
        review.helpful_count = Math.max(0, (review.helpful_count || 0) - 1);
      } else {
        review.unhelpful_count = Math.max(0, (review.unhelpful_count || 0) - 1);
      }
      if (review_vote_type === 'helpful') {
        review.helpful_count = (review.helpful_count || 0) + 1;
      } else {
        review.unhelpful_count = (review.unhelpful_count || 0) + 1;
      }
      await review.save();
      return { action: 'switched', review_vote_type };
    }

    await Vote.create({ review_id, buyer_id, review_vote_type });
    if (review_vote_type === 'helpful') {
      review.helpful_count = (review.helpful_count || 0) + 1;
    } else {
      review.unhelpful_count = (review.unhelpful_count || 0) + 1;
    }
    await review.save();
    return { action: 'created', review_vote_type };
  },

  /* ---- Report Review ---- */
  async reportReview(
    buyer_id: string,
    review_id: string,
    reason: string,
    details: string,
  ) {
    const Review = await getReviewModel();
    const Report = await getReviewReportModel();

    const review = await Review.findOne({ review_id, review_status: 'published' });
    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    const existingReport = await Report.findOne({ review_id, buyer_id });
    if (existingReport) {
      throw new AppError(409, 'You have already reported this review.');
    }

    await Report.create({
      review_id,
      buyer_id,
      reason,
      details: details || '',
      status: 'pending',
    });

    return { reported: true };
  },
};
