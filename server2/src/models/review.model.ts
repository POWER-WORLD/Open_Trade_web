import mongoose, { Schema, InferSchemaType } from 'mongoose';

const reviewSchema = new Schema(
  {
    review_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    order_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120
    },
    booking_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120
    },
    buyer_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    target_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      index: true
    },
    comment: {
      type: String,
      default: '',
      maxlength: 4000
    },
    images: {
      type: [String],
      default: []
    },
    is_deleted: {
      type: Boolean,
      default: false
    },
    deleted_at: {
      type: Date,
      default: null
    },
    deleted_by: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'reviews'
  }
);

reviewSchema.index({ buyer_id: 1, target_id: 1 });
reviewSchema.index({ target_id: 1, rating: 1, createdAt: -1 });

export type Review = InferSchemaType<typeof reviewSchema>;
export type ReviewDocument = mongoose.HydratedDocument<Review>;

export const BuyerReviewModel =
  (mongoose.models.BuyerReview as mongoose.Model<Review>) ||
  mongoose.model<Review>('BuyerReview', reviewSchema);
