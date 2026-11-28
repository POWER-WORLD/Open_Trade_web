import mongoose from 'mongoose';

const trackingEventSchema = new mongoose.Schema({
  status: {
    type: String,
    required: true
  },
  location: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const shipmentSchema = new mongoose.Schema(
  {
    shipment_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    seller_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    order_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    carrier_id: {
      type: String,
      default: ''
    },
    carrier_name: {
      type: String,
      default: ''
    },
    tracking_number: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['pending', 'pickup_requested', 'in_transit', 'out_for_delivery', 'delivered', 'failed'],
      default: 'pending'
    },
    estimated_delivery: {
      type: Date,
      default: null
    },
    tracking_history: [trackingEventSchema]
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'shipments'
  }
);

shipmentSchema.index({ seller_id: 1, status: 1, createdAt: -1 });
shipmentSchema.index({ seller_id: 1, order_id: 1 });
shipmentSchema.index({ seller_id: 1, shipment_id: 1 });

export const Shipment =
  mongoose.models.Shipment ||
  mongoose.model('Shipment', shipmentSchema);
