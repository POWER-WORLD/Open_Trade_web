import mongoose, { Schema, InferSchemaType } from 'mongoose';

const buyerActivityLogSchema = new Schema(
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
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    entity_type: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120,
    },
    entity_id: {
      type: String,
      default: null,
      trim: true,
      maxlength: 220,
    },
    description: {
      type: String,
      default: '',
      maxlength: 2000,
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
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'buyer_activity_logs',
  },
);

buyerActivityLogSchema.index({ buyer_id: 1, createdAt: -1 });
buyerActivityLogSchema.index({ action: 1, createdAt: -1 });

export type BuyerActivityLog = InferSchemaType<typeof buyerActivityLogSchema>;
export type BuyerActivityLogDocument = mongoose.HydratedDocument<BuyerActivityLog>;

export const BuyerActivityLogModel =
  (mongoose.models.BuyerActivityLog as mongoose.Model<BuyerActivityLog>) ||
  mongoose.model<BuyerActivityLog>('BuyerActivityLog', buyerActivityLogSchema);
