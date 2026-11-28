import mongoose from 'mongoose';

const returnRequestSchema = new mongoose.Schema(
  {
    return_id: {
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
    customer_name: {
      type: String,
      default: ''
    },
    items: {
      type: mongoose.Schema.Types.Mixed,
      default: []
    },
    reason: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['requested', 'approved', 'rejected', 'in_transit', 'received', 'refunded'],
      default: 'requested'
    },
    refund_amount: {
      type: Number,
      default: 0
    },
    return_tracking_number: {
      type: String,
      default: ''
    },
    return_carrier: {
      type: String,
      default: ''
    },
    restocking_fee: {
      type: Number,
      default: 0
    },
    notes: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'return_requests'
  }
);

returnRequestSchema.index({ seller_id: 1, status: 1, createdAt: -1 });
returnRequestSchema.index({ seller_id: 1, return_id: 1 });

export const ReturnRequest =
  mongoose.models.ReturnRequest ||
  mongoose.model('ReturnRequest', returnRequestSchema);
