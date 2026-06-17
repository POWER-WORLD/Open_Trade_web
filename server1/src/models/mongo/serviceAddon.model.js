import mongoose from 'mongoose';

const serviceAddonSchema = new mongoose.Schema(
  {
    addon_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    service_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    addonName: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    price: {
      type: mongoose.Schema.Types.Decimal128,
      default: 0
    },
    durationMinutes: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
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
    }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'service_addons'
  }
);

serviceAddonSchema.index({ service_id: 1, status: 1 });

export const ServiceAddon =
  mongoose.models.ServiceAddon ||
  mongoose.model('ServiceAddon', serviceAddonSchema);
