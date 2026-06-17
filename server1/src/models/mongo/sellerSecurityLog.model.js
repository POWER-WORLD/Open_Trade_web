import mongoose from 'mongoose';

const sellerSecurityLogSchema = new mongoose.Schema(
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
    eventType: {
      type: String,
      required: true,
      enum: ['login', 'logout', 'password_change', 'failed_login', 'account_locked', 'token_refresh', 'mfa_enabled', 'mfa_disabled'],
      index: true
    },
    ipAddress: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      default: null
    },
    status: {
      type: String,
      enum: ['success', 'failure'],
      required: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'seller_security_logs'
  }
);

sellerSecurityLogSchema.index({ seller_id: 1, eventType: 1, createdAt: -1 });

export const SellerSecurityLog =
  mongoose.models.SellerSecurityLog ||
  mongoose.model('SellerSecurityLog', sellerSecurityLogSchema);
