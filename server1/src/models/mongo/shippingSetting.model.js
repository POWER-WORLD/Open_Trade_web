import mongoose from 'mongoose';

const shippingSettingSchema = new mongoose.Schema(
  {
    seller_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    free_shipping_threshold: {
      type: Number,
      default: 0
    },
    flat_rate: {
      type: Number,
      default: 0
    },
    handling_fee: {
      type: Number,
      default: 0
    },
    origin_address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      country: { type: String, default: '' },
      zip: { type: String, default: '' }
    },
    shipping_zones: [
      {
        name: { type: String, required: true },
        rate: { type: Number, default: 0 },
        estimated_days: { type: String, default: '' },
        countries: [{ type: String }]
      }
    ],
    package_sizes: [
      {
        name: { type: String, required: true },
        length: { type: Number, default: 0 },
        width: { type: Number, default: 0 },
        height: { type: Number, default: 0 },
        max_weight: { type: Number, default: 0 }
      }
    ]
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'shipping_settings'
  }
);

export const ShippingSetting =
  mongoose.models.ShippingSetting ||
  mongoose.model('ShippingSetting', shippingSettingSchema);
