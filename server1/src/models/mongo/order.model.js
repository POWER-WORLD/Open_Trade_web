import mongoose from 'mongoose';

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

const orderSchema = new mongoose.Schema(
  {
    order_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    buyer_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    seller_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    totalAmount: {
      type: mongoose.Schema.Types.Decimal128,
      default: 0
    },
    currency: {
      type: String,
      default: 'INR'
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending',
      index: true
    },
    shippingAddress: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    paymentMethod: {
      type: String,
      default: null
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'partial', 'refunded'],
      default: 'unpaid'
    },
    notes: {
      type: String,
      default: ''
    },
    is_deleted: {
      type: Boolean,
      default: false
    },
    deleted_at: {
      type: Date,
      default: null
    },
    deleted_by: {
      type: String,
      default: null
    },
    created_by: {
      type: String,
      default: null
    },
    updated_by: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'orders'
  }
);

orderSchema.index({ shop_id: 1, status: 1, createdAt: -1 });
orderSchema.index({ buyer_id: 1, createdAt: -1 });
orderSchema.index({ seller_id: 1, status: 1 });

export const Order =
  mongoose.models.Order ||
  mongoose.model('Order', orderSchema);
