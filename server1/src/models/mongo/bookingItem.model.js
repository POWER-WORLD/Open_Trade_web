import mongoose from 'mongoose';

const bookingItemSchema = new mongoose.Schema(
  {
    booking_item_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    booking_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    service_id: {
      type: String,
      required: true,
      trim: true
    },
    serviceName: {
      type: String,
      default: ''
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1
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
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending'
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'booking_items'
  }
);

bookingItemSchema.index({ booking_id: 1 });

export const BookingItem =
  mongoose.models.BookingItem ||
  mongoose.model('BookingItem', bookingItemSchema);
