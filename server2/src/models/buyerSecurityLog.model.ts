import mongoose, { Schema, InferSchemaType } from 'mongoose';

const buyerSecurityLogSchema = new Schema(
  {
    log_id: {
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
    event_type: {
      type: String,
      required: true,
      enum: ['login', 'logout', 'password_change', 'failed_login', 'account_locked', 'token_refresh', 'mfa_enabled', 'mfa_disabled'],
      index: true,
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
    status: {
      type: String,
      enum: ['success', 'failure'],
      required: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'buyer_security_logs',
  },
);

buyerSecurityLogSchema.index({ buyer_id: 1, event_type: 1, createdAt: -1 });

export type BuyerSecurityLog = InferSchemaType<typeof buyerSecurityLogSchema>;
export type BuyerSecurityLogDocument = mongoose.HydratedDocument<BuyerSecurityLog>;

export const BuyerSecurityLogModel =
  (mongoose.models.BuyerSecurityLog as mongoose.Model<BuyerSecurityLog>) ||
  mongoose.model<BuyerSecurityLog>('BuyerSecurityLog', buyerSecurityLogSchema);
