import mongoose, { Schema, InferSchemaType } from 'mongoose';

// ── service_executors ──

const serviceExecutorSchema = new Schema(
  {
    executor_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180
    },
    email: {
      type: String,
      default: null,
      trim: true,
      maxlength: 180
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30
    },
    categories: {
      type: [String],
      required: true,
      default: ['general'],
      index: true
    },
    subcategories: {
      type: [String],
      required: true,
      default: [],
      index: true
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended', 'on_break'],
      default: 'active',
      index: true
    },
    isAvailable: {
      type: Boolean,
      default: false,
      index: true
    },
    // Canonical fields (SSOT)
    provider_id: {
      type: String,
      default: null,
      index: true,
      trim: true,
      maxlength: 120
    },
    provider_name: {
      type: String,
      default: null,
      trim: true,
      maxlength: 180
    },
    provider_email: {
      type: String,
      default: null,
      trim: true,
      maxlength: 180
    },
    provider_phone_number: {
      type: String,
      default: null,
      trim: true,
      maxlength: 30
    },
    provider_status: {
      type: String,
      enum: ['active', 'inactive', 'suspended', 'on_break'],
      default: 'active',
      index: true
    },
    provider_is_available: {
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
    collection: 'service_executors',
    toJSON: {
      virtuals: true,
      transform: (_doc: any, ret: any) => {
        delete ret.passwordHash;
        delete ret.hashedPassword;
        delete ret.password;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc: any, ret: any) => {
        delete ret.passwordHash;
        delete ret.hashedPassword;
        delete ret.password;
        return ret;
      },
    }
  }
);

serviceExecutorSchema.pre('save', function () {
  const doc = this as any;
  if (doc.executor_id && !doc.provider_id) doc.provider_id = doc.executor_id;
  if (doc.provider_id && !doc.executor_id) doc.executor_id = doc.provider_id;
  if (doc.fullName && !doc.provider_name) doc.provider_name = doc.fullName;
  if (doc.email && !doc.provider_email) doc.provider_email = doc.email;
  if (doc.phone && !doc.provider_phone_number) doc.provider_phone_number = doc.phone;
  if (doc.status && !doc.provider_status) doc.provider_status = doc.status;
  if (doc.isAvailable !== undefined && doc.provider_is_available === undefined) doc.provider_is_available = doc.isAvailable;
});

serviceExecutorSchema.virtual('providerId')
  .get(function (this: any) {
    return this.provider_id || this.executor_id;
  })
  .set(function (this: any, v: string) {
    this.provider_id = v;
    this.executor_id = v;
  });

serviceExecutorSchema.virtual('operatorId')
  .get(function (this: any) {
    return this.executor_id;
  })
  .set(function (this: any, v: string) {
    this.executor_id = v;
  });

serviceExecutorSchema.virtual('operator_id')
  .get(function (this: any) {
    return this.executor_id;
  })
  .set(function (this: any, v: string) {
    this.executor_id = v;
  });

serviceExecutorSchema.virtual('executorId')
  .get(function (this: any) {
    return this.executor_id;
  })
  .set(function (this: any, v: string) {
    this.executor_id = v;
  });

serviceExecutorSchema.virtual('employeeId')
  .get(function (this: any) {
    return this.executor_id;
  })
  .set(function (this: any, v: string) {
    this.executor_id = v;
  });

serviceExecutorSchema.index({ status: 1, isAvailable: 1 });

// ── service_executor_profiles ──

const serviceExecutorProfileSchema = new Schema(
  {
    executor_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    avatarUrl: {
      type: String,
      default: null,
      maxlength: 2000
    },
    dateOfBirth: {
      type: Date,
      default: null
    },
    addressLine: {
      type: String,
      default: '',
      maxlength: 255
    },
    city: {
      type: String,
      default: '',
      maxlength: 120
    },
    totalServicesCompleted: {
      type: Number,
      default: 0,
      min: 0
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'service_executor_profiles',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

serviceExecutorProfileSchema.virtual('operatorId')
  .get(function (this: any) {
    return this.executor_id;
  })
  .set(function (this: any, v: string) {
    this.executor_id = v;
  });

serviceExecutorProfileSchema.virtual('operator_id')
  .get(function (this: any) {
    return this.executor_id;
  })
  .set(function (this: any, v: string) {
    this.executor_id = v;
  });

serviceExecutorProfileSchema.virtual('executorId')
  .get(function (this: any) {
    return this.executor_id;
  })
  .set(function (this: any, v: string) {
    this.executor_id = v;
  });

// ── service_assignments ──

const serviceAssignmentSchema = new Schema(
  {
    assignment_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      maxlength: 120
    },
    booking_id: {
      type: String,
      required: true,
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
    status: {
      type: String,
      enum: ['assigned', 'accepted', 'in_progress', 'completed', 'failed'],
      default: 'assigned',
      index: true
    },
    scheduledAt: {
      type: Date,
      default: null
    },
    startedAt: {
      type: Date,
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'service_assignments'
  }
);

serviceAssignmentSchema.index({ executor_id: 1, status: 1 });

// ── active_services ──

const activeServiceSchema = new Schema(
  {
    session_id: {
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
    current_latitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    current_longitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    last_ping_at: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'active_services'
  }
);

export type ServiceExecutor = InferSchemaType<typeof serviceExecutorSchema>;
export type ServiceExecutorProfile = InferSchemaType<typeof serviceExecutorProfileSchema>;
export type ServiceAssignment = InferSchemaType<typeof serviceAssignmentSchema>;
export type ActiveService = InferSchemaType<typeof activeServiceSchema>;

export const ServiceExecutorModel =
  (mongoose.models.ServiceExecutor as mongoose.Model<ServiceExecutor>) ||
  mongoose.model<ServiceExecutor>('ServiceExecutor', serviceExecutorSchema);

export const ServiceExecutorProfileModel =
  (mongoose.models.ServiceExecutorProfile as mongoose.Model<ServiceExecutorProfile>) ||
  mongoose.model<ServiceExecutorProfile>('ServiceExecutorProfile', serviceExecutorProfileSchema);

export const ServiceAssignmentModel =
  (mongoose.models.ServiceAssignment as mongoose.Model<ServiceAssignment>) ||
  mongoose.model<ServiceAssignment>('ServiceAssignment', serviceAssignmentSchema);

export const ActiveServiceModel =
  (mongoose.models.ActiveService as mongoose.Model<ActiveService>) ||
  mongoose.model<ActiveService>('ActiveService', activeServiceSchema);
