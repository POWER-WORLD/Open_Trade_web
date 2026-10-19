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
    offer_title: {
      type: String,
      required: true,
      trim: true
    },
    offer_description: {
      type: String,
      default: ''
    },
    offer_discount_type: {
      type: String,
      enum: ['percentage', 'flat', 'buy_x_get_y'],
      required: true
    },
    offer_discount_value: {
      type: Number,
      required: true,
      min: 0
    },
    applicable_to: {
      type: String,
      enum: ['all', 'products', 'services', 'categories'],
      default: 'all'
    },
    target_ids: {
      type: [String],
      default: []
    },
    offer_valid_from: {
      type: Date,
      default: null
    },
    offer_valid_until: {
      type: Date,
      default: null
    },
    offer_status: {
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

offerSchema.index({ shop_id: 1, offer_status: 1 });

export const Offer =
  mongoose.models.Offer ||
  mongoose.model('Offer', offerSchema);
