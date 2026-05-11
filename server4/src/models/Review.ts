import mongoose, { Schema, Document } from 'mongoose';

export interface IReview extends Document {
  review_id: string;
  targetId: string; // productId, serviceId, or shopId
  targetType: string;
  reviewerId: string; // buyerId
  rating: number;
  comment: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema: Schema = new Schema(
  {
    review_id: { type: String, required: true, unique: true },
    targetId: { type: String, required: true },
    targetType: { type: String, enum: ['product', 'service', 'shop'], required: true },
    reviewerId: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
    status: { type: String, enum: ['published', 'flagged', 'hidden'], default: 'published' },
  },
  { timestamps: true, collection: 'Review' }
);

export default mongoose.models.Review || mongoose.model<IReview>('Review', ReviewSchema);
