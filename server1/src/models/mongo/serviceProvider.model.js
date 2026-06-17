import mongoose from 'mongoose';

const SERVICE_STATUSES = ['active', 'inactive', 'suspended', 'archived', 'draft'];
const LOCATION_TYPES = ['online_only', 'physical_store', 'both'];

const serviceProviderSchema = new mongoose.Schema(
  {
    provider_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    seller_id: {
      type: String,
      required: true,
      index: true,
      trim: true
    },
    spaceName: {
      type: String,
      required: true,
      trim: true
    },
    spaceType: {
      type: String,
      required: true,
      trim: true
    },
    categories: {
      type: [String],
      default: []
    },
    subcategories: {
      type: [String],
      default: []
    },
    shopLogoUrl: {
      type: String,
      default: null
    },
    coverBannerImageUrl: {
      type: String,
      default: null
    },
    shopDescription: {
      type: String,
      default: null
    },
    establishedYear: {
      type: Number,
      default: null
    },
    businessEmail: {
      type: String,
      default: null,
      trim: true
    },
    businessPhone: {
      type: String,
      default: null,
      trim: true
    },
    locationType: {
      type: String,
      enum: LOCATION_TYPES,
      default: 'online_only'
    },
    serviceCapacity: {
      type: Number,
      default: 1,
      min: 1
    },
    operatingHours: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    holidayMode: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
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
    deleted_by: {
      type: String,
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
    collection: 'service_providers'
  }
);

serviceProviderSchema.index({ seller_id: 1, status: 1 });

export const ServiceProvider =
  mongoose.models.ServiceProvider ||
  mongoose.model('ServiceProvider', serviceProviderSchema);
