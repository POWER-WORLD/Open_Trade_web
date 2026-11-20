import mongoose from 'mongoose';

const packageSchema = new mongoose.Schema(
  {
    package_name: {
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
    duration_days: {
      type: Number,
      default: 0,
      min: 0
    },
    max_bookings: {
      type: Number,
      default: 0,
      min: 0
    },
    is_active: {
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
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    shopId: {
      type: String,
      default: null,
      trim: true
    },
    service_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    serviceId: {
      type: String,
      default: null,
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
    updated_by: {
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

pricePoliciesManagementSchema.pre('validate', function (next) {
  if (!this.shopId && this.shop_id) this.shopId = this.shop_id;
  if (!this.serviceId && this.service_id) this.serviceId = this.service_id;
  if (!this.shop_id && this.shopId) this.shop_id = this.shopId;
  if (!this.service_id && this.serviceId) this.service_id = this.serviceId;
  next();
});

pricePoliciesManagementSchema.index({ shop_id: 1, service_id: 1 }, { unique: true });

export const PricePoliciesManagement =
  mongoose.models.PricePoliciesManagement ||
  mongoose.model('PricePoliciesManagement', pricePoliciesManagementSchema);
