import mongoose from 'mongoose';

const reviewResponseSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      default: '',
      trim: true
    },
    responded_by: {
      type: String,
      default: '',
      trim: true
    },
    responded_at: {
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
      trim: true,
      index: true
    },
    shop_id: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    target_type: {
      type: String,
      required: true,
      enum: ['shop', 'product', 'service', 'provider'],
      index: true
    },
    target_id: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    target_name: {
      type: String,
      default: '',
      trim: true
    },
    buyer_id: {
      type: String,
      default: '',
      trim: true,
      index: true
    },
    buyer_name: {
      type: String,
      default: 'Anonymous',
      trim: true
    },
    reviewer_id: {
      type: String,
      default: '',
      trim: true
    },
    reviewer_name: {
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
    verified_purchase: {
      type: Boolean,
      default: false
    },
    helpful_count: {
      type: Number,
      default: 0,
      min: 0
    },
    unhelpful_count: {
      type: Number,
      default: 0,
      min: 0
    },
    response: {
      type: reviewResponseSchema,
      default: () => ({})
    },
    order_id: {
      type: String,
      default: '',
      trim: true
    },
    booking_id: {
      type: String,
      default: '',
      trim: true
    },
    media_urls: {
      type: [String],
      default: []
    },
    is_edited: {
      type: Boolean,
      default: false
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({})
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'reviews'
  }
);

reviewsRatingsSchema.index({ shop_id: 1, target_type: 1, target_id: 1, createdAt: -1 });
reviewsRatingsSchema.index({ shop_id: 1, target_type: 1, status: 1, createdAt: -1 });
reviewsRatingsSchema.index({ shop_id: 1, target_type: 1, rating: 1 });
reviewsRatingsSchema.index({ review_id: 1 }, { unique: true, sparse: true });
reviewsRatingsSchema.index({ buyer_id: 1, target_type: 1, target_id: 1 });
reviewsRatingsSchema.index({ target_type: 1, target_id: 1, status: 1, createdAt: -1 });

export const ReviewsRatings =
  mongoose.models.ReviewsRatings ||
  mongoose.model('ReviewsRatings', reviewsRatingsSchema);