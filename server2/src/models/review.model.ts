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
    // Canonical fields (SSOT)
    review_rating: {
      type: Number,
      min: 1,
      max: 5
    },
    review_title: {
      type: String,
      default: '',
      maxlength: 300
    },
    review_description: {
      type: String,
      default: '',
      maxlength: 4000
    },
    review_images: {
      type: [String],
      default: []
    },
    review_status: {
      type: String,
      default: 'published'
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

reviewSchema.pre('save', function () {
  const doc = this as any;
  if (doc.rating && !doc.review_rating) doc.review_rating = doc.rating;
  if (doc.review_rating && !doc.rating) doc.rating = doc.review_rating;
  if (doc.comment && !doc.review_description) doc.review_description = doc.comment;
  if (doc.review_description && !doc.comment) doc.comment = doc.review_description;
  if (doc.images && !doc.review_images) doc.review_images = doc.images;
  if (doc.review_images && !doc.images) doc.images = doc.review_images;
});

reviewSchema.index({ buyer_id: 1, target_id: 1 });
reviewSchema.index({ target_id: 1, rating: 1, createdAt: -1 });

export type Review = InferSchemaType<typeof reviewSchema>;
export type ReviewDocument = mongoose.HydratedDocument<Review>;

export const BuyerReviewModel =
  (mongoose.models.BuyerReview as mongoose.Model<Review>) ||
  mongoose.model<Review>('BuyerReview', reviewSchema);
