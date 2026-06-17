import mongoose, { Schema, InferSchemaType } from 'mongoose';

const adminNotificationSchema = new Schema(
  {
    notification_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    admin_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    type: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 220
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info'
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'admin_notifications'
  }
);

adminNotificationSchema.index({ admin_id: 1, isRead: 1, createdAt: -1 });

export type AdminNotification = InferSchemaType<typeof adminNotificationSchema>;
export type AdminNotificationDocument = mongoose.HydratedDocument<AdminNotification>;

export const AdminNotificationModel =
  (mongoose.models.AdminNotification as mongoose.Model<AdminNotification>) ||
  mongoose.model<AdminNotification>('AdminNotification', adminNotificationSchema);
