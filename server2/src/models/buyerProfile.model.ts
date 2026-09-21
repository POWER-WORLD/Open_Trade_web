import mongoose, { Schema, InferSchemaType } from 'mongoose';

const buyerProfileSchema = new Schema(
  {
    buyer_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120,
    },
    buyer_profile_image: {
      type: String,
      default: null,
      trim: true,
      maxlength: 2000,
    },
    preferences: {
      theme: { type: String, default: 'light', enum: ['light', 'dark', 'system'] },
      language: { type: String, default: 'en', trim: true },
      notifications: {
        email: { type: Boolean, default: true },
        push: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
      },
    },
    buyer_loyalty_tier: {
      type: String,
      enum: ['bronze', 'silver', 'gold', 'platinum'],
      default: 'bronze',
      index: true,
    },
    buyer_loyalty_points: {
      type: Number,
      default: 0,
      min: 0,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'buyer_profiles',
  },
);

export type BuyerProfile = InferSchemaType<typeof buyerProfileSchema>;
export type BuyerProfileDocument = mongoose.HydratedDocument<BuyerProfile>;

export const BuyerProfileModel =
  (mongoose.models.BuyerProfile as mongoose.Model<BuyerProfile>) ||
  mongoose.model<BuyerProfile>('BuyerProfile', buyerProfileSchema);
