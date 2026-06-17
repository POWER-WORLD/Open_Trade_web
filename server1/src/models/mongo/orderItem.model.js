import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    order_item_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    order_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    product_id: {
      type: String,
      default: null,
      trim: true
    },
    variant_id: {
      type: String,
      default: null,
      trim: true
    },
    productName: {
      type: String,
      default: ''
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1
    },
    unitPrice: {
      type: mongoose.Schema.Types.Decimal128,
      default: 0
    },
    totalPrice: {
      type: mongoose.Schema.Types.Decimal128,
      default: 0
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'],
      default: 'pending'
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'order_items'
  }
);

orderItemSchema.index({ order_id: 1 });

export const OrderItem =
  mongoose.models.OrderItem ||
  mongoose.model('OrderItem', orderItemSchema);
