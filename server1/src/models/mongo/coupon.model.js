import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    coupon_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    shop_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    description: {
      type: String,
      default: ''
    },
    discountType: {
      type: String,
      enum: ['percentage', 'flat'],
      required: true
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0
    },
    minOrderAmount: {
      type: mongoose.Schema.Types.Decimal128,
      default: 0
    },
    maxDiscountAmount: {
      type: mongoose.Schema.Types.Decimal128,
      default: null
    },
    usageLimit: {
      type: Number,
      default: null
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0
    },
    validFrom: {
      type: Date,
      default: null
    },
    validUntil: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'expired'],
      default: 'active',
      index: true
    },
    // Canonical fields (SSOT)
    coupon_code: {
      type: String,
      trim: true,
      uppercase: true
    },
    coupon_description: {
      type: String,
      default: ''
    },
    coupon_discount_type: {
      type: String,
      enum: ['percentage', 'flat']
    },
    coupon_discount_value: {
      type: Number,
      min: 0
    },
    coupon_min_order_amount: {
      type: mongoose.Schema.Types.Decimal128,
      default: 0
    },
    coupon_max_discount_amount: {
      type: mongoose.Schema.Types.Decimal128,
      default: null
    },
    coupon_usage_limit: {
      type: Number,
      default: null
    },
    coupon_used_count: {
      type: Number,
      default: 0,
      min: 0
    },
    coupon_valid_from: {
      type: Date,
      default: null
    },
    coupon_valid_until: {
      type: Date,
      default: null
    },
    coupon_status: {
      type: String,
      enum: ['active', 'inactive', 'expired'],
      default: 'active'
    },
    is_deleted: {
      type: Boolean,
      default: false
    },
    deleted_at: {
      type: Date,
      default: null
    },
    created_by: {
      type: String,
      default: null
    },
    updated_by: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'coupons'
  }
);

function syncCouponFields(doc) {
  if (doc.code && !doc.coupon_code) doc.coupon_code = doc.code;
  if (doc.coupon_code && !doc.code) doc.code = doc.coupon_code;
  if (doc.description && !doc.coupon_description) doc.coupon_description = doc.description;
  if (doc.coupon_description && !doc.description) doc.description = doc.coupon_description;
  if (doc.discountType && !doc.coupon_discount_type) doc.coupon_discount_type = doc.discountType;
  if (doc.coupon_discount_type && !doc.discountType) doc.discountType = doc.coupon_discount_type;
  if (doc.discountValue !== undefined && doc.coupon_discount_value === undefined) doc.coupon_discount_value = doc.discountValue;
  if (doc.coupon_discount_value !== undefined && doc.discountValue === undefined) doc.discountValue = doc.coupon_discount_value;
  if (doc.minOrderAmount !== undefined && doc.coupon_min_order_amount === undefined) doc.coupon_min_order_amount = doc.minOrderAmount;
  if (doc.coupon_min_order_amount !== undefined && doc.minOrderAmount === undefined) doc.minOrderAmount = doc.coupon_min_order_amount;
  if (doc.maxDiscountAmount !== undefined && doc.coupon_max_discount_amount === undefined) doc.coupon_max_discount_amount = doc.maxDiscountAmount;
  if (doc.coupon_max_discount_amount !== undefined && doc.maxDiscountAmount === undefined) doc.maxDiscountAmount = doc.coupon_max_discount_amount;
  if (doc.usageLimit !== undefined && doc.coupon_usage_limit === undefined) doc.coupon_usage_limit = doc.usageLimit;
  if (doc.coupon_usage_limit !== undefined && doc.usageLimit === undefined) doc.usageLimit = doc.coupon_usage_limit;
  if (doc.usedCount !== undefined && doc.coupon_used_count === undefined) doc.coupon_used_count = doc.usedCount;
  if (doc.coupon_used_count !== undefined && doc.usedCount === undefined) doc.usedCount = doc.coupon_used_count;
  if (doc.validFrom && !doc.coupon_valid_from) doc.coupon_valid_from = doc.validFrom;
  if (doc.coupon_valid_from && !doc.validFrom) doc.validFrom = doc.coupon_valid_from;
  if (doc.validUntil && !doc.coupon_valid_until) doc.coupon_valid_until = doc.validUntil;
  if (doc.coupon_valid_until && !doc.validUntil) doc.validUntil = doc.coupon_valid_until;
  if (doc.status && !doc.coupon_status) doc.coupon_status = doc.status;
  if (doc.coupon_status && !doc.status) doc.status = doc.coupon_status;
}

couponSchema.pre('validate', function () {
  syncCouponFields(this);
});

couponSchema.pre('save', function () {
  syncCouponFields(this);
});

couponSchema.index({ shop_id: 1, coupon_code: 1 });
couponSchema.index({ shop_id: 1, code: 1 });
couponSchema.index({ shop_id: 1, status: 1 });

export const Coupon =
  mongoose.models.Coupon ||
  mongoose.model('Coupon', couponSchema);
