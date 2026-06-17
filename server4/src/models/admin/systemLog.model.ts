import mongoose, { Schema, InferSchemaType } from 'mongoose';

const systemLogSchema = new Schema(
  {
    log_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    level: {
      type: String,
      enum: ['debug', 'info', 'warn', 'error', 'fatal'],
      required: true,
      index: true
    },
    service: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    message: {
      type: String,
      required: true,
      maxlength: 4000
    },
    stackTrace: {
      type: String,
      default: null
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'system_logs'
  }
);

systemLogSchema.index({ level: 1, service: 1, createdAt: -1 });

export type SystemLog = InferSchemaType<typeof systemLogSchema>;
export type SystemLogDocument = mongoose.HydratedDocument<SystemLog>;

export const SystemLogModel =
  (mongoose.models.SystemLog as mongoose.Model<SystemLog>) ||
  mongoose.model<SystemLog>('SystemLog', systemLogSchema);
