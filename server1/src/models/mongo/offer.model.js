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
    offer_title: {
      type: String,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    offer_description: {
      type: String,
      default: ''
    },
    discountType: {
      type: String,
      enum: ['percentage', 'flat', 'buy_x_get_y'],
      required: true
    },
    offer_discount_type: {
      type: String,
      enum: ['percentage', 'flat', 'buy_x_get_y']
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0
    },
    offer_discount_value: {
      type: Number,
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
    offer_valid_from: {
      type: Date,
      default: null
    },
    validUntil: {
      type: Date,
      default: null
    },
    offer_valid_until: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'expired'],
      default: 'active',
      index: true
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

function syncOfferFields(doc) {
  if (doc.title && !doc.offer_title) doc.offer_title = doc.title;
  if (doc.offer_title && !doc.title) doc.title = doc.offer_title;
  if (doc.description && !doc.offer_description) doc.offer_description = doc.description;
  if (doc.offer_description && !doc.description) doc.description = doc.offer_description;
  if (doc.discountType && !doc.offer_discount_type) doc.offer_discount_type = doc.discountType;
  if (doc.offer_discount_type && !doc.discountType) doc.discountType = doc.offer_discount_type;
  if (doc.discountValue !== undefined && doc.offer_discount_value === undefined) doc.offer_discount_value = doc.discountValue;
  if (doc.offer_discount_value !== undefined && doc.discountValue === undefined) doc.discountValue = doc.offer_discount_value;
  if (doc.validFrom && !doc.offer_valid_from) doc.offer_valid_from = doc.validFrom;
  if (doc.offer_valid_from && !doc.validFrom) doc.validFrom = doc.offer_valid_from;
  if (doc.validUntil && !doc.offer_valid_until) doc.offer_valid_until = doc.validUntil;
  if (doc.offer_valid_until && !doc.validUntil) doc.validUntil = doc.offer_valid_until;
  if (doc.status && !doc.offer_status) doc.offer_status = doc.status;
  if (doc.offer_status && !doc.status) doc.status = doc.offer_status;
}

offerSchema.pre('validate', function () {
  syncOfferFields(this);
});

offerSchema.pre('save', function () {
  syncOfferFields(this);
});

offerSchema.index({ shop_id: 1, status: 1 });

export const Offer =
  mongoose.models.Offer ||
  mongoose.model('Offer', offerSchema);
