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
      default: null,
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
    // Canonical fields (SSOT)
    delivery_latitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    delivery_longitude: {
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

activeDeliverySchema.pre('save', function () {
  const doc = this as any;
  if (doc.delivery_id && !doc.agent_id) doc.agent_id = doc.delivery_id;
  if (doc.agent_id && !doc.delivery_id) doc.delivery_id = doc.agent_id;
  if (doc.current_latitude && !doc.delivery_latitude) doc.delivery_latitude = doc.current_latitude;
  if (doc.delivery_latitude && !doc.current_latitude) doc.current_latitude = doc.delivery_latitude;
  if (doc.current_longitude && !doc.delivery_longitude) doc.delivery_longitude = doc.current_longitude;
  if (doc.delivery_longitude && !doc.current_longitude) doc.current_longitude = doc.delivery_longitude;
});

activeDeliverySchema.index({ agent_id: 1 });
activeDeliverySchema.index({ last_ping_at: -1 });

export type ActiveDelivery = InferSchemaType<typeof activeDeliverySchema>;
export type ActiveDeliveryDocument = mongoose.HydratedDocument<ActiveDelivery>;

export const ActiveDeliveryModel =
  (mongoose.models.ActiveDelivery as mongoose.Model<ActiveDelivery>) ||
  mongoose.model<ActiveDelivery>('ActiveDelivery', activeDeliverySchema);
