import mongoose, { Schema, InferSchemaType } from 'mongoose';

const activeDeliverySchema = new Schema(
  {
    delivery_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    agent_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    current_latitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    current_longitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    last_ping_at: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'active_deliveries'
  }
);

activeDeliverySchema.index({ agent_id: 1 });
activeDeliverySchema.index({ last_ping_at: -1 });

export type ActiveDelivery = InferSchemaType<typeof activeDeliverySchema>;
export type ActiveDeliveryDocument = mongoose.HydratedDocument<ActiveDelivery>;

export const ActiveDeliveryModel =
  (mongoose.models.ActiveDelivery as mongoose.Model<ActiveDelivery>) ||
  mongoose.model<ActiveDelivery>('ActiveDelivery', activeDeliverySchema);
