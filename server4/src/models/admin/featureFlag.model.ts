import mongoose, { Schema, InferSchemaType } from 'mongoose';

const featureFlagSchema = new Schema(
  {
    flag_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      default: '',
      maxlength: 2000
    },
    is_enabled: {
      type: Boolean,
      default: false,
      index: true
    },
    rules: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'feature_flags'
  }
);

export type FeatureFlag = InferSchemaType<typeof featureFlagSchema>;
export type FeatureFlagDocument = mongoose.HydratedDocument<FeatureFlag>;

export const FeatureFlagModel =
  (mongoose.models.FeatureFlag as mongoose.Model<FeatureFlag>) ||
  mongoose.model<FeatureFlag>('FeatureFlag', featureFlagSchema);
