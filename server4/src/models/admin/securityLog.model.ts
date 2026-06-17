import mongoose, { Schema, InferSchemaType } from 'mongoose';

const securityLogSchema = new Schema(
  {
    log_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    actor_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    eventType: {
      type: String,
      required: true,
      enum: ['login', 'logout', 'failed_login', 'password_change', 'account_locked', 'suspicious_activity', 'ip_blocked', 'brute_force_detected'],
      index: true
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
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'low',
      index: true
    },
    status: {
      type: String,
      enum: ['success', 'failure', 'blocked'],
      required: true
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'security_logs'
  }
);

securityLogSchema.index({ actor_id: 1, eventType: 1, createdAt: -1 });
securityLogSchema.index({ severity: 1, createdAt: -1 });

export type SecurityLog = InferSchemaType<typeof securityLogSchema>;
export type SecurityLogDocument = mongoose.HydratedDocument<SecurityLog>;

export const SecurityLogModel =
  (mongoose.models.SecurityLog as mongoose.Model<SecurityLog>) ||
  mongoose.model<SecurityLog>('SecurityLog', securityLogSchema);
