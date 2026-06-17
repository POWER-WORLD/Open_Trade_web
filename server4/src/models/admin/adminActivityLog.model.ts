import mongoose, { Schema, InferSchemaType } from 'mongoose';

const adminActivityLogSchema = new Schema(
  {
    log_id: {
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
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    entityType: {
      type: String,
      default: null,
      trim: true,
      maxlength: 120
    },
    entityId: {
      type: String,
      default: null,
      trim: true,
      maxlength: 220
    },
    description: {
      type: String,
      default: '',
      maxlength: 2000
    },
    ipAddress: {
      type: String,
      default: null,
      maxlength: 80
    },
    userAgent: {
      type: String,
      default: null,
      maxlength: 500
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'admin_activity_logs'
  }
);

adminActivityLogSchema.index({ admin_id: 1, createdAt: -1 });
adminActivityLogSchema.index({ action: 1, createdAt: -1 });

export type AdminActivityLog = InferSchemaType<typeof adminActivityLogSchema>;
export type AdminActivityLogDocument = mongoose.HydratedDocument<AdminActivityLog>;

export const AdminActivityLogModel =
  (mongoose.models.AdminActivityLog as mongoose.Model<AdminActivityLog>) ||
  mongoose.model<AdminActivityLog>('AdminActivityLog', adminActivityLogSchema);
