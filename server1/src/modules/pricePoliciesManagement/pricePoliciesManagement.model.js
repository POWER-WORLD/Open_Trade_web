import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema(
  {
    packageName: {
      type: String,
      default: '',
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    price: {
      type: Number,
      default: 0,
      min: 0
    },
    durationDays: {
      type: Number,
      default: 0,
      min: 0
    },
    maxBookings: {
      type: Number,
      default: 0,
      min: 0
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    _id: false
  }
);

const pricePoliciesManagementSchema = new mongoose.Schema(
  {
    shopId: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    serviceId: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    pricing: {
      currency: {
        type: String,
        default: 'INR'
      },
      listPrice: {
        type: Number,
        default: 0,
        min: 0
      },
      salePrice: {
        type: Number,
        default: 0,
        min: 0
      },
      taxRate: {
        type: Number,
        default: 0,
        min: 0
      },
      advancePaymentPercent: {
        type: Number,
        default: 0,
        min: 0
      },
      billingCycle: {
        type: String,
        enum: ['one_time', 'hourly', 'daily', 'weekly', 'monthly', 'yearly'],
        default: 'one_time'
      }
    },
    policies: {
      cancellationWindowHours: {
        type: Number,
        default: 0,
        min: 0
      },
      cancellationFeeType: {
        type: String,
        enum: ['none', 'percentage', 'flat'],
        default: 'none'
      },
      cancellationFeeValue: {
        type: Number,
        default: 0,
        min: 0
      },
      rescheduleAllowed: {
        type: Boolean,
        default: true
      },
      rescheduleWindowHours: {
        type: Number,
        default: 0,
        min: 0
      },
      refundPolicyText: {
        type: String,
        default: ''
      },
      termsAndConditions: {
        type: String,
        default: ''
      }
    },
    packages: {
      type: [packageSchema],
      default: []
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'draft'],
      default: 'active',
      index: true
    },
    updatedBy: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'price_policies_management',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

pricePoliciesManagementSchema.virtual('service_id')
  .get(function () {
    return this.serviceId;
  })
  .set(function (val) {
    this.serviceId = val;
  });

pricePoliciesManagementSchema.index({ shopId: 1, serviceId: 1 }, { unique: true });

export const PricePoliciesManagement =
  mongoose.models.PricePoliciesManagement ||
  mongoose.model('PricePoliciesManagement', pricePoliciesManagementSchema);
