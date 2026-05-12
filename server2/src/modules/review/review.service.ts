import mongoose, { type Connection } from 'mongoose';
import crypto from 'node:crypto';

import { env } from '../../config/env';
import { prisma } from '../../config/db';
import { AppError } from '../../utils/appError';
import { marketplaceService } from '../marketplace/marketplace.service';
import type { EntityType } from './review.schema';

/* ------------------------------------------------------------------ */
/*  MongoDB connection (reuses seller MongoDB)                        */
/* ------------------------------------------------------------------ */

let sellerMongoConnectionPromise: Promise<Connection> | null = null;

async function getSellerMongoConnection(): Promise<Connection> {
  if (sellerMongoConnectionPromise) {
    return sellerMongoConnectionPromise;
  }

  if (!env.sellerMongoDatabaseUrl) {
    throw new AppError(503, 'Seller MongoDB is not configured.');
  }

  const connection = mongoose.createConnection(env.sellerMongoDatabaseUrl, {
    dbName: env.sellerMongoDatabaseName,
    autoIndex: false,
  });

  sellerMongoConnectionPromise = connection.asPromise();
  return sellerMongoConnectionPromise;
}

/* ------------------------------------------------------------------ */
/*  Review Model (registered on seller MongoDB connection)            */
/* ------------------------------------------------------------------ */

const reviewResponseSchema = new mongoose.Schema(
  {
    text: { type: String, default: '', trim: true },
    respondedBy: { type: String, default: '', trim: true },
    respondedAt: { type: Date, default: null },
  },
  { _id: false },
);

const reviewSchema = new mongoose.Schema(
  {
    review_id: { type: String, required: true, trim: true },
    shopId: { type: String, required: true, trim: true, index: true },
    targetType: {
      type: String,
      required: true,
      enum: ['shop', 'product', 'service', 'provider'],
      index: true,
    },
    targetId: { type: String, required: true, trim: true, index: true },
    targetName: { type: String, default: '', trim: true },
    buyerId: { type: String, default: '', trim: true, index: true },
    reviewerId: { type: String, default: '', trim: true },
    reviewerName: { type: String, default: 'Anonymous', trim: true },
    orderId: { type: String, default: '', trim: true },
    bookingId: { type: String, default: '', trim: true },
    rating: { type: Number, required: true, min: 1, max: 5, index: true },
    title: { type: String, default: '', trim: true },
    comment: { type: String, default: '', trim: true },
    mediaUrls: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['published', 'hidden', 'flagged', 'deleted'],
      default: 'published',
      index: true,
    },
    verifiedPurchase: { type: Boolean, default: false },
    isEdited: { type: Boolean, default: false },
    helpfulCount: { type: Number, default: 0, min: 0 },
    unhelpfulCount: { type: Number, default: 0, min: 0 },
    response: { type: reviewResponseSchema, default: () => ({}) },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'reviews_&_ratings',
  },
);

reviewSchema.index({ review_id: 1 }, { unique: true, sparse: true });
reviewSchema.index({ buyerId: 1, targetType: 1, targetId: 1 });
reviewSchema.index({ targetType: 1, targetId: 1, status: 1, createdAt: -1 });
reviewSchema.index({ shopId: 1, targetType: 1, targetId: 1, createdAt: -1 });

/* Vote tracking */
const reviewVoteSchema = new mongoose.Schema(
  {
    reviewId: { type: String, required: true, trim: true, index: true },
    buyerId: { type: String, required: true, trim: true },
    voteType: { type: String, required: true, enum: ['helpful', 'unhelpful'] },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'review_votes',
  },
);

reviewVoteSchema.index({ reviewId: 1, buyerId: 1 }, { unique: true });

/* Report tracking */
const reviewReportSchema = new mongoose.Schema(
  {
    reviewId: { type: String, required: true, trim: true, index: true },
    buyerId: { type: String, required: true, trim: true },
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

reviewReportSchema.index({ reviewId: 1, buyerId: 1 }, { unique: true });

/* ------------------------------------------------------------------ */
/*  Model cache for the seller connection                             */
/* ------------------------------------------------------------------ */

let ReviewModel: mongoose.Model<any> | null = null;
let ReviewVoteModel: mongoose.Model<any> | null = null;
let ReviewReportModel: mongoose.Model<any> | null = null;

async function getReviewModel() {
  if (ReviewModel) return ReviewModel;
  const conn = await getSellerMongoConnection();
  ReviewModel = conn.model('ReviewsRatings', reviewSchema);
  return ReviewModel;
}

async function getReviewVoteModel() {
  if (ReviewVoteModel) return ReviewVoteModel;
  const conn = await getSellerMongoConnection();
  ReviewVoteModel = conn.model('ReviewVote', reviewVoteSchema);
  return ReviewVoteModel;
}

async function getReviewReportModel() {
  if (ReviewReportModel) return ReviewReportModel;
  const conn = await getSellerMongoConnection();
  ReviewReportModel = conn.model('ReviewReport', reviewReportSchema);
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
  highest: { rating: -1, createdAt: -1 },
  lowest: { rating: 1, createdAt: -1 },
  helpful: { helpfulCount: -1, createdAt: -1 },
};

async function hasEligibleCompletion(buyerId: string, entityType: EntityType, entityId: string) {
  if (entityType === 'product') {
    const order = await prisma.order.findFirst({
      where: {
        buyerId,
        OR: [{ status: 'delivered' }, { deliveryStatus: 'delivered' }],
        items: {
          some: {
            productId: entityId,
          },
        },
      },
      select: { orderId: true },
    });

    return Boolean(order);
  }

  if (entityType === 'shop') {
    const deliveredFilter = {
      buyerId,
      OR: [{ status: 'delivered' }, { deliveryStatus: 'delivered' }],
    };

    const orderByShop = await prisma.order.findFirst({
      where: {
        ...deliveredFilter,
        shopId: entityId,
      },
      select: { orderId: true },
    });

    if (orderByShop) {
      return true;
    }

    const shops = await marketplaceService.getShops();
    const shop = shops.find((item) => item.id === entityId);

    if (!shop) {
      return false;
    }

    const sellerIds = [shop.sellerId, shop.sellerUserId].filter((value) => Boolean(value));

    if (sellerIds.length === 0) {
      return false;
    }

    const orderBySeller = await prisma.order.findFirst({
      where: {
        ...deliveredFilter,
        sellerId: { in: sellerIds },
      },
      select: { orderId: true },
    });

    return Boolean(orderBySeller);
  }

  if (entityType === 'service') {
    const booking = await prisma.booking.findFirst({
      where: {
        buyerId,
        serviceId: entityId,
        OR: [{ status: 'completed' }, { completionStatus: 'completed' }],
      },
      select: { bookingId: true },
    });

    return Boolean(booking);
  }

  if (entityType === 'provider') {
    const booking = await prisma.booking.findFirst({
      where: {
        buyerId,
        providerId: entityId,
        OR: [{ status: 'completed' }, { completionStatus: 'completed' }],
      },
      select: { bookingId: true },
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
    buyerId: string,
    buyerName: string,
    input: {
      entityType: EntityType;
      entityId: string;
      shopId: string;
      sellerId?: string;
      orderId?: string;
      bookingId?: string;
      rating: number;
      title?: string;
      reviewText?: string;
      mediaUrls?: string[];
    },
  ) {
    const Review = await getReviewModel();

    const eligible = await hasEligibleCompletion(buyerId, input.entityType, input.entityId);
    if (!eligible) {
      throw new AppError(403, 'Complete your order or booking before reviewing.');
    }

    // Check duplicate
    const existingReview = await Review.findOne({
      buyerId,
      targetType: input.entityType,
      targetId: input.entityId,
      status: { $ne: 'deleted' },
    }).lean();

    if (existingReview) {
      throw new AppError(409, 'You have already reviewed this item.');
    }

    const reviewDoc = await Review.create({
      review_id: generateReviewId(),
      shopId: input.shopId,
      targetType: input.entityType,
      targetId: input.entityId,
      targetName: '',
      buyerId,
      reviewerId: buyerId,
      reviewerName: buyerName || 'Anonymous',
      orderId: input.orderId || '',
      bookingId: input.bookingId || '',
      rating: input.rating,
      title: input.title || '',
      comment: input.reviewText || '',
      mediaUrls: input.mediaUrls || [],
      status: 'published',
      verifiedPurchase: true,
      isEdited: false,
      helpfulCount: 0,
      unhelpfulCount: 0,
      response: { text: '', respondedBy: '', respondedAt: null },
      metadata: {},
    });

    return reviewDoc.toObject();
  },

  /* ---- Update Review ---- */
  async updateReview(
    buyerId: string,
    reviewId: string,
    input: {
      rating?: number;
      title?: string;
      reviewText?: string;
      mediaUrls?: string[];
    },
  ) {
    const Review = await getReviewModel();

    const review = await Review.findOne({
      review_id: reviewId,
      status: { $ne: 'deleted' },
    });

    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    if (review.buyerId !== buyerId) {
      throw new AppError(403, 'You can only edit your own reviews.');
    }

    if (input.rating !== undefined) review.rating = input.rating;
    if (input.title !== undefined) review.title = input.title;
    if (input.reviewText !== undefined) review.comment = input.reviewText;
    if (input.mediaUrls !== undefined) review.mediaUrls = input.mediaUrls;
    review.isEdited = true;

    await review.save();
    return review.toObject();
  },

  /* ---- Delete Review (soft) ---- */
  async deleteReview(buyerId: string, reviewId: string) {
    const Review = await getReviewModel();

    const review = await Review.findOne({
      review_id: reviewId,
      status: { $ne: 'deleted' },
    });

    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    if (review.buyerId !== buyerId) {
      throw new AppError(403, 'You can only delete your own reviews.');
    }

    review.status = 'deleted';
    await review.save();
  },

  /* ---- Get Buyer's Own Reviews ---- */
  async getBuyerReviews(
    buyerId: string,
    options: { page: number; limit: number; entityType?: EntityType },
  ) {
    const Review = await getReviewModel();

    const filter: Record<string, any> = {
      buyerId,
      status: { $ne: 'deleted' },
    };

    if (options.entityType) {
      filter.targetType = options.entityType;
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
    entityType: EntityType,
    entityId: string,
    options: { page: number; limit: number; sort: string; rating?: number },
  ) {
    const Review = await getReviewModel();

    const filter: Record<string, any> = {
      targetType: entityType,
      targetId: entityId,
      status: 'published',
    };

    if (options.rating) {
      filter.rating = options.rating;
    }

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
  async getEntityRatingStats(entityType: EntityType, entityId: string) {
    const Review = await getReviewModel();

    const filter = {
      targetType: entityType,
      targetId: entityId,
      status: 'published',
    };

    const reviews = await Review.find(filter).select('rating').lean();

    const breakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;

    for (const review of reviews) {
      const r = Math.round(Number(review.rating));
      if (r >= 1 && r <= 5) {
        breakdown[r] = (breakdown[r] ?? 0) + 1;
      }
      sum += Number(review.rating) || 0;
    }

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0 ? Number((sum / totalReviews).toFixed(2)) : 0;

    return {
      averageRating,
      totalReviews,
      ratingBreakdown: breakdown,
    };
  },

  /* ---- Check Eligibility ---- */
  async checkEligibility(buyerId: string, entityType: EntityType, entityId: string) {
    const Review = await getReviewModel();

    const existing = await Review.findOne({
      buyerId,
      targetType: entityType,
      targetId: entityId,
      status: { $ne: 'deleted' },
    }).lean();

    if (existing) {
      return {
        canReview: false,
        existingReviewId: existing ? (existing as any).review_id : null,
        eligibilityReason: 'already_reviewed',
      };
    }

    const eligible = await hasEligibleCompletion(buyerId, entityType, entityId);

    if (!eligible) {
      return {
        canReview: false,
        existingReviewId: null,
        eligibilityReason: 'not_completed',
      };
    }

    return {
      canReview: true,
      existingReviewId: null,
      eligibilityReason: 'eligible',
    };
  },

  /* ---- Vote on Review ---- */
  async voteReview(buyerId: string, reviewId: string, voteType: 'helpful' | 'unhelpful') {
    const Review = await getReviewModel();
    const Vote = await getReviewVoteModel();

    const review = await Review.findOne({ review_id: reviewId, status: 'published' });
    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    if (review.buyerId === buyerId) {
      throw new AppError(400, 'You cannot vote on your own review.');
    }

    const existingVote = await Vote.findOne({ reviewId, buyerId });

    if (existingVote) {
      if (existingVote.voteType === voteType) {
        // Remove vote (toggle off)
        await Vote.deleteOne({ _id: existingVote._id });
        if (voteType === 'helpful') {
          review.helpfulCount = Math.max(0, (review.helpfulCount || 0) - 1);
        } else {
          review.unhelpfulCount = Math.max(0, (review.unhelpfulCount || 0) - 1);
        }
        await review.save();
        return { action: 'removed', voteType };
      }

      // Switch vote
      const oldType = existingVote.voteType;
      existingVote.voteType = voteType;
      await existingVote.save();

      if (oldType === 'helpful') {
        review.helpfulCount = Math.max(0, (review.helpfulCount || 0) - 1);
      } else {
        review.unhelpfulCount = Math.max(0, (review.unhelpfulCount || 0) - 1);
      }
      if (voteType === 'helpful') {
        review.helpfulCount = (review.helpfulCount || 0) + 1;
      } else {
        review.unhelpfulCount = (review.unhelpfulCount || 0) + 1;
      }
      await review.save();
      return { action: 'switched', voteType };
    }

    // New vote
    await Vote.create({ reviewId, buyerId, voteType });
    if (voteType === 'helpful') {
      review.helpfulCount = (review.helpfulCount || 0) + 1;
    } else {
      review.unhelpfulCount = (review.unhelpfulCount || 0) + 1;
    }
    await review.save();
    return { action: 'created', voteType };
  },

  /* ---- Report Review ---- */
  async reportReview(
    buyerId: string,
    reviewId: string,
    reason: string,
    details: string,
  ) {
    const Review = await getReviewModel();
    const Report = await getReviewReportModel();

    const review = await Review.findOne({ review_id: reviewId, status: 'published' });
    if (!review) {
      throw new AppError(404, 'Review not found.');
    }

    const existingReport = await Report.findOne({ reviewId, buyerId });
    if (existingReport) {
      throw new AppError(409, 'You have already reported this review.');
    }

    await Report.create({
      reviewId,
      buyerId,
      reason,
      details: details || '',
      status: 'pending',
    });

    return { reported: true };
  },
};
