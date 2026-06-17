import mongoose from 'mongoose';

const reviewsSummarySchema = new mongoose.Schema(
  {
    summary_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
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
      index: true,
      trim: true
    },
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    ratingDistribution: {
      1: { type: Number, default: 0, min: 0 },
      2: { type: Number, default: 0, min: 0 },
      3: { type: Number, default: 0, min: 0 },
      4: { type: Number, default: 0, min: 0 },
      5: { type: Number, default: 0, min: 0 }
    },
    lastReviewAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'reviews_summary'
  }
);

reviewsSummarySchema.index({ targetType: 1, targetId: 1 }, { unique: true });

export const ReviewsSummary =
  mongoose.models.ReviewsSummary ||
  mongoose.model('ReviewsSummary', reviewsSummarySchema);
