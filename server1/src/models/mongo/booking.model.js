import mongoose from 'mongoose';

const BOOKING_STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'];

const bookingSchema = new mongoose.Schema(
  {
    booking_id: {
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
    provider_id: {
      type: String,
      default: null,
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
    scheduledAt: {
      type: Date,
      default: null
    },
    durationMinutes: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'pending',
      index: true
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
    collection: 'bookings'
  }
);

bookingSchema.index({ shop_id: 1, status: 1, createdAt: -1 });
bookingSchema.index({ buyer_id: 1, createdAt: -1 });
bookingSchema.index({ provider_id: 1, status: 1 });

export const Booking =
  mongoose.models.Booking ||
  mongoose.model('Booking', bookingSchema);
