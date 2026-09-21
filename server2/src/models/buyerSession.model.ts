import mongoose, { Schema, InferSchemaType } from 'mongoose';

const buyerSessionSchema = new Schema(
  {
    session_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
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
    token_hash: {
      type: String,
      required: true,
    },
    ip_address: {
      type: String,
      default: null,
      maxlength: 80,
    },
    user_agent: {
      type: String,
      default: null,
      maxlength: 500,
    },
    device_info: {
      type: Schema.Types.Mixed,
      default: {},
    },
    is_active: {
      type: Boolean,
      default: true,
      index: true,
    },
    last_accessed_at: {
      type: Date,
      default: Date.now,
    },
    expires_at: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'buyer_sessions',
  },
);

buyerSessionSchema.index({ buyer_id: 1, is_active: 1 });

export type BuyerSession = InferSchemaType<typeof buyerSessionSchema>;
export type BuyerSessionDocument = mongoose.HydratedDocument<BuyerSession>;

export const BuyerSessionModel =
  (mongoose.models.BuyerSession as mongoose.Model<BuyerSession>) ||
  mongoose.model<BuyerSession>('BuyerSession', buyerSessionSchema);
