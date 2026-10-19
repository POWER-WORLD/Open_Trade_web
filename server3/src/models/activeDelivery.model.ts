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

activeDeliverySchema.index({ delivery_id: 1 });
activeDeliverySchema.index({ last_ping_at: -1 });

export type ActiveDeliveryDoc = InferSchemaType<typeof activeDeliverySchema> & {
  _id: mongoose.Types.ObjectId;
};
export type ActiveDelivery = InferSchemaType<typeof activeDeliverySchema>;
export type ActiveDeliveryDocument = ActiveDeliveryDoc;

export const ActiveDelivery =
  mongoose.models.ActiveDelivery ||
  mongoose.model('ActiveDelivery', activeDeliverySchema);
export const ActiveDeliveryModel = ActiveDelivery;
