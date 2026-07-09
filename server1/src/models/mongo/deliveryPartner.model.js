import mongoose from 'mongoose';

const deliveryPartnerSchema = new mongoose.Schema(
  {
    partner_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    seller_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    name: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'inactive'
    },
    api_key: {
      type: String,
      default: ''
    },
    base_charge: {
      type: Number,
      default: 0
    },
    rate_per_kg: {
      type: Number,
      default: 0
    },
    is_custom: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'delivery_partners'
  }
);

// Composite unique index to ensure a seller has at most one connection per partner
deliveryPartnerSchema.index({ seller_id: 1, partner_id: 1 }, { unique: true });

export const DeliveryPartner =
  mongoose.models.DeliveryPartner ||
  mongoose.model('DeliveryPartner', deliveryPartnerSchema);
