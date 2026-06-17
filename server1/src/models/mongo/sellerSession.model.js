import mongoose from 'mongoose';

const sellerSessionSchema = new mongoose.Schema(
  {
    session_id: {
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
    tokenHash: {
      type: String,
      required: true
    },
    ipAddress: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      default: null
    },
    deviceInfo: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'seller_sessions'
  }
);

sellerSessionSchema.index({ seller_id: 1, isActive: 1 });

export const SellerSession =
  mongoose.models.SellerSession ||
  mongoose.model('SellerSession', sellerSessionSchema);
