import mongoose, { Schema, InferSchemaType } from 'mongoose';

const workSessionSchema = new Schema(
  {
    session_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    worker_id: {
      type: String,
      required: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    workerType: {
      type: String,
      enum: ['delivery_agent', 'service_executor'],
      required: true,
      index: true
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    endedAt: {
      type: Date,
      default: null
    },
    durationMinutes: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'terminated'],
      default: 'active',
      index: true
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'work_sessions'
  }
);

workSessionSchema.index({ worker_id: 1, startedAt: -1 });

export type WorkSession = InferSchemaType<typeof workSessionSchema>;
export type WorkSessionDocument = mongoose.HydratedDocument<WorkSession>;

export const WorkSessionModel =
  (mongoose.models.WorkSession as mongoose.Model<WorkSession>) ||
  mongoose.model<WorkSession>('WorkSession', workSessionSchema);
