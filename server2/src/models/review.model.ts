import mongoose, { Schema, InferSchemaType } from 'mongoose';

const reviewSchema = new Schema(
  {
    review_id: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    order_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    booking_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    buyer_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120,
    },
    shop_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    product_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    service_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    review_entity_type: {
      type: String,
      required: true,
      enum: ['shop', 'product', 'service', 'provider'],
      index: true,
    },
    review_entity_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120,
    },
    review_rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      index: true,
    },
    review_title: {
      type: String,
      default: '',
      maxlength: 300,
    },
    review_description: {
      type: String,
      default: '',
      maxlength: 4000,
    },
    review_images: {
      type: [String],
      default: [],
    },
    review_status: {
      type: String,
      default: 'published',
      index: true,
    },
    is_deleted: {
      type: Boolean,
      default: false,
    },
    deleted_at: {
      type: Date,
      default: null,
    },
    deleted_by: {
      type: String,
      default: null,
    },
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

export type ReviewDocument = InferSchemaType<typeof reviewSchema>;
export const Review =
  mongoose.models.ReviewsRatings ||
  mongoose.models.Review ||
  mongoose.model('Review', reviewSchema);
