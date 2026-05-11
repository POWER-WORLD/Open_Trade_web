import mongoose from 'mongoose';

const reviewResponseSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      default: '',
      trim: true
    },
    respondedBy: {
      type: String,
      default: '',
      trim: true
    },
    respondedAt: {
      type: Date,
      default: null
    }
  },
  {
    _id: false
  }
);

const reviewsRatingsSchema = new mongoose.Schema(
  {
    review_id: {
      type: String,
      required: true,
      trim: true
    },
    shopId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    targetType: {
      type: String,
      required: true,
      enum: ['shop', 'product', 'service', 'provider'],
      index: true
    },
    targetId: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    targetName: {
      type: String,
      default: '',
      trim: true
    },
    reviewerId: {
      type: String,
      default: '',
      trim: true
    },
    reviewerName: {
      type: String,
      default: 'Anonymous',
      trim: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      index: true
    },
    title: {
      type: String,
      default: '',
      trim: true
    },
    comment: {
      type: String,
      default: '',
      trim: true
    },
    status: {
      type: String,
      enum: ['published', 'hidden', 'flagged'],
      default: 'published',
      index: true
    },
    verifiedPurchase: {
      type: Boolean,
      default: false
    },
    helpfulCount: {
      type: Number,
      default: 0,
      min: 0
    },
    response: {
      type: reviewResponseSchema,
      default: () => ({})
    },
    buyerId: {
      type: String,
      default: '',
      trim: true,
      index: true
    },
    orderId: {
      type: String,
      default: '',
      trim: true
    },
    bookingId: {
      type: String,
      default: '',
      trim: true
    },
    mediaUrls: {
      type: [String],
      default: []
    },
    isEdited: {
      type: Boolean,
      default: false
    },
    unhelpfulCount: {
      type: Number,
      default: 0,
      min: 0
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'reviews_&_ratings'
  }
);

reviewsRatingsSchema.index({ shopId: 1, targetType: 1, targetId: 1, createdAt: -1 });
reviewsRatingsSchema.index({ shopId: 1, targetType: 1, status: 1, createdAt: -1 });
reviewsRatingsSchema.index({ shopId: 1, targetType: 1, rating: 1 });
reviewsRatingsSchema.index({ review_id: 1 }, { unique: true, sparse: true });
reviewsRatingsSchema.index({ buyerId: 1, targetType: 1, targetId: 1 });
reviewsRatingsSchema.index({ targetType: 1, targetId: 1, status: 1, createdAt: -1 });

export const ReviewsRatings =
  mongoose.models.ReviewsRatings ||
  mongoose.model('ReviewsRatings', reviewsRatingsSchema);