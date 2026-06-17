import mongoose, { Schema, InferSchemaType } from 'mongoose';

const buyerSessionSchema = new Schema(
  {
    session_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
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
    tokenHash: {
      type: String,
      required: true
    },
    ipAddress: {
      type: String,
      default: null,
      maxlength: 80
    },
    userAgent: {
      type: String,
      default: null,
      maxlength: 500
    },
    deviceInfo: {
      type: Schema.Types.Mixed,
      default: {}
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'buyer_sessions'
  }
);

buyerSessionSchema.index({ buyer_id: 1, isActive: 1 });

export type BuyerSession = InferSchemaType<typeof buyerSessionSchema>;
export type BuyerSessionDocument = mongoose.HydratedDocument<BuyerSession>;

export const BuyerSessionModel =
  (mongoose.models.BuyerSession as mongoose.Model<BuyerSession>) ||
  mongoose.model<BuyerSession>('BuyerSession', buyerSessionSchema);
