import mongoose from 'mongoose';

const offerSchema = new mongoose.Schema(
  {
    offer_id: {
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
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    discountType: {
      type: String,
      enum: ['percentage', 'flat', 'buy_x_get_y'],
      required: true
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0
    },
    applicableTo: {
      type: String,
      enum: ['all', 'products', 'services', 'categories'],
      default: 'all'
    },
    targetIds: {
      type: [String],
      default: []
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
    collection: 'offers'
  }
);

offerSchema.index({ shop_id: 1, status: 1 });

export const Offer =
  mongoose.models.Offer ||
  mongoose.model('Offer', offerSchema);
