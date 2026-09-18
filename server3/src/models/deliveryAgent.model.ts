import mongoose, { Schema, InferSchemaType } from 'mongoose';

// ── delivery_agents ──

const deliveryAgentSchema = new Schema(
  {
    agent_id: {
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
    vehicleType: {
      type: String,
      enum: ['bike', 'scooter', 'car', 'van', 'bicycle', 'on_foot'],
      default: 'bike'
    },
    vehicleNumber: {
      type: String,
      default: null,
      trim: true,
      maxlength: 30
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
    currentLatitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    currentLongitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    // Canonical fields (SSOT)
    delivery_id: {
      type: String,
      default: null,
      index: true,
      trim: true,
      maxlength: 120
    },
    delivery_full_name: {
      type: String,
      default: null,
      trim: true,
      maxlength: 180
    },
    delivery_email: {
      type: String,
      default: null,
      trim: true,
      maxlength: 180
    },
    delivery_phone_number: {
      type: String,
      default: null,
      trim: true,
      maxlength: 30
    },
    delivery_vehicle_type: {
      type: String,
      enum: ['bike', 'scooter', 'car', 'van', 'bicycle', 'on_foot'],
      default: 'bike'
    },
    delivery_vehicle_number: {
      type: String,
      default: null,
      trim: true,
      maxlength: 30
    },
    delivery_status: {
      type: String,
      enum: ['active', 'inactive', 'suspended', 'on_break'],
      default: 'active',
      index: true
    },
    delivery_is_available: {
      type: Boolean,
      default: false,
      index: true
    },
    delivery_latitude: {
      type: Schema.Types.Decimal128,
      default: null
    },
    delivery_longitude: {
      type: Schema.Types.Decimal128,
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
    collection: 'delivery_agents',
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

deliveryAgentSchema.pre('save', function () {
  const doc = this as any;
  if (doc.agent_id && !doc.delivery_id) doc.delivery_id = doc.agent_id;
  if (doc.delivery_id && !doc.agent_id) doc.agent_id = doc.delivery_id;
  if (doc.fullName && !doc.delivery_full_name) doc.delivery_full_name = doc.fullName;
  if (doc.email && !doc.delivery_email) doc.delivery_email = doc.email;
  if (doc.phone && !doc.delivery_phone_number) doc.delivery_phone_number = doc.phone;
  if (doc.vehicleType && !doc.delivery_vehicle_type) doc.delivery_vehicle_type = doc.vehicleType;
  if (doc.vehicleNumber && !doc.delivery_vehicle_number) doc.delivery_vehicle_number = doc.vehicleNumber;
  if (doc.status && !doc.delivery_status) doc.delivery_status = doc.status;
  if (doc.isAvailable !== undefined && doc.delivery_is_available === undefined) doc.delivery_is_available = doc.isAvailable;
  if (doc.currentLatitude && !doc.delivery_latitude) doc.delivery_latitude = doc.currentLatitude;
  if (doc.currentLongitude && !doc.delivery_longitude) doc.delivery_longitude = doc.currentLongitude;
});

deliveryAgentSchema.virtual('agentId')
  .get(function (this: any) {
    return this.delivery_id || this.agent_id;
  })
  .set(function (this: any, v: string) {
    this.agent_id = v;
    this.delivery_id = v;
  });

deliveryAgentSchema.virtual('deliveryId')
  .get(function (this: any) {
    return this.delivery_id || this.agent_id;
  })
  .set(function (this: any, v: string) {
    this.delivery_id = v;
    this.agent_id = v;
  });

deliveryAgentSchema.virtual('employeeId')
  .get(function (this: any) {
    return this.agent_id;
  })
  .set(function (this: any, v: string) {
    this.agent_id = v;
  });

deliveryAgentSchema.index({ status: 1, isAvailable: 1 });

// ── delivery_agent_profiles ──

const deliveryAgentProfileSchema = new Schema(
  {
    agent_id: {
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
    emergencyContact: {
      type: String,
      default: null,
      maxlength: 30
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
    idProofType: {
      type: String,
      default: null
    },
    idProofNumber: {
      type: String,
      default: null
    },
    idProofDocumentUrl: {
      type: String,
      default: null,
      maxlength: 2000
    },
    totalDeliveries: {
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
    collection: 'delivery_agent_profiles',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

deliveryAgentProfileSchema.virtual('agentId')
  .get(function (this: any) {
    return this.agent_id;
  })
  .set(function (this: any, v: string) {
    this.agent_id = v;
  });

export type DeliveryAgent = InferSchemaType<typeof deliveryAgentSchema>;
export type DeliveryAgentProfile = InferSchemaType<typeof deliveryAgentProfileSchema>;

export const DeliveryAgentModel =
  (mongoose.models.DeliveryAgent as mongoose.Model<DeliveryAgent>) ||
  mongoose.model<DeliveryAgent>('DeliveryAgent', deliveryAgentSchema);

export const DeliveryAgentProfileModel =
  (mongoose.models.DeliveryAgentProfile as mongoose.Model<DeliveryAgentProfile>) ||
  mongoose.model<DeliveryAgentProfile>('DeliveryAgentProfile', deliveryAgentProfileSchema);
