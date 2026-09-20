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
    coupon_code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    coupon_description: {
      type: String,
      default: ''
    },
    coupon_discount_type: {
      type: String,
      enum: ['percentage', 'flat'],
      required: true
    },
    coupon_discount_value: {
      type: Number,
      required: true,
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
      default: 'active',
      index: true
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

couponSchema.index({ shop_id: 1, coupon_code: 1 });
couponSchema.index({ shop_id: 1, coupon_status: 1 });

export const Coupon =
  mongoose.models.Coupon ||
  mongoose.model('Coupon', couponSchema);
