import mongoose, { Schema, InferSchemaType } from 'mongoose';

const ASSIGNMENT_STATUSES = ['assigned', 'accepted', 'picked_up', 'delivered', 'failed'] as const;

const timelineEntrySchema = new Schema(
  {
    status: { type: String, required: true, trim: true },
    timestamp: { type: Date, default: Date.now },
    note: { type: String, default: '', maxlength: 500 }
  },
  { _id: false }
);

const deliveryAssignmentSchema = new Schema(
  {
    delivery_assignment_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    order_id: {
      type: String,
      required: true,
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
    delivery_assignment_status: {
      type: String,
      enum: ASSIGNMENT_STATUSES,
      default: 'assigned',
      index: true
    },
    delivery_distance_km: {
      type: Number,
      default: 0,
      min: 0
    },
    delivery_eta: {
      type: Date,
      default: null
    },
    timeline: {
      type: [timelineEntrySchema],
      default: []
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'delivery_assignments'
  }
);

deliveryAssignmentSchema.index({ delivery_id: 1, delivery_assignment_status: 1 });
deliveryAssignmentSchema.index({ order_id: 1 });

export type DeliveryAssignment = InferSchemaType<typeof deliveryAssignmentSchema>;
export type DeliveryAssignmentDocument = mongoose.HydratedDocument<DeliveryAssignment>;

export const DeliveryAssignmentModel =
  (mongoose.models.DeliveryAssignment as mongoose.Model<DeliveryAssignment>) ||
  mongoose.model<DeliveryAssignment>('DeliveryAssignment', deliveryAssignmentSchema);
