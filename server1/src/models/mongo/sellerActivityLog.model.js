import mongoose from 'mongoose';

const sellerActivityLogSchema = new mongoose.Schema(
  {
    log_id: {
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
    action: {
      type: String,
      required: true,
      trim: true
    },
    entityType: {
      type: String,
      default: null,
      trim: true
    },
    entityId: {
      type: String,
      default: null,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    ipAddress: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      default: null
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'seller_activity_logs'
  }
);

sellerActivityLogSchema.index({ seller_id: 1, createdAt: -1 });
sellerActivityLogSchema.index({ action: 1, createdAt: -1 });

export const SellerActivityLog =
  mongoose.models.SellerActivityLog ||
  mongoose.model('SellerActivityLog', sellerActivityLogSchema);
