import mongoose from 'mongoose';

const sellerNotificationSchema = new mongoose.Schema(
  {
    notification_id: {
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
    type: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    body: {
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
    isRead: {
      type: Boolean,
      default: false
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'seller_notifications'
  }
);

sellerNotificationSchema.index({ seller_id: 1, isRead: 1, createdAt: -1 });
sellerNotificationSchema.index({ seller_id: 1, type: 1, createdAt: -1 });

export const SellerNotification =
  mongoose.models.SellerNotification ||
  mongoose.model('SellerNotification', sellerNotificationSchema);
