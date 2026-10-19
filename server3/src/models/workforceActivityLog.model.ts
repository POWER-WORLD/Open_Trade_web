import mongoose, { Schema, InferSchemaType } from 'mongoose';

// ── delivery_activity_logs ──

const deliveryActivityLogSchema = new Schema(
  {
    log_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    delivery_id: {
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
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'delivery_activity_logs'
  }
);

deliveryActivityLogSchema.index({ delivery_id: 1, createdAt: -1 });

// ── executor_activity_logs ──

const executorActivityLogSchema = new Schema(
  {
    log_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    executor_id: {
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
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'executor_activity_logs'
  }
);

executorActivityLogSchema.index({ executor_id: 1, createdAt: -1 });

export type DeliveryActivityLog = InferSchemaType<typeof deliveryActivityLogSchema>;
export type ExecutorActivityLog = InferSchemaType<typeof executorActivityLogSchema>;

export const DeliveryActivityLogModel =
  (mongoose.models.DeliveryActivityLog as mongoose.Model<DeliveryActivityLog>) ||
  mongoose.model<DeliveryActivityLog>('DeliveryActivityLog', deliveryActivityLogSchema);

export const ExecutorActivityLogModel =
  (mongoose.models.ExecutorActivityLog as mongoose.Model<ExecutorActivityLog>) ||
  mongoose.model<ExecutorActivityLog>('ExecutorActivityLog', executorActivityLogSchema);
