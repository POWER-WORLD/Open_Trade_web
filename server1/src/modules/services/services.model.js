import mongoose from 'mongoose';

const servicesSchema = new mongoose.Schema(
  {
    // Canonical fields (SSOT)
    service_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    provider_id: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    seller_id: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    service_name: {
      type: String,
      required: true,
      trim: true
    },
    service_description: {
      type: String,
      default: ''
    },
    service_price: {
      type: Number,
      required: true,
      min: 0
    },
    service_category_id: {
      type: String,
      default: 'general',
      trim: true,
      index: true
    },
    service_subcategory_id: {
      type: String,
      default: 'general',
      trim: true,
      index: true
    },
    service_status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true
    },
    service_visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true
    },
    service_images: {
      type: [String],
      default: []
    },

    // Legacy schema compatibility fields
    shopId: { type: String, trim: true },
    sellerId: { type: String, trim: true },
    sellerUserId: { type: String, default: null, trim: true },
    serviceName: { type: String, trim: true },
    description: { type: String, default: '' },
    category: { type: String, trim: true },
    subcategory: { type: String, trim: true },
    price: { type: Number },
    location: { type: mongoose.Schema.Types.Mixed, default: '' },
    images: { type: [String], default: [] },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    slug: { type: String, default: null, trim: true },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  {
    timestamps: true,
    versionKey: false,
    collection: 'services',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

servicesSchema.pre('save', function (next) {
  if (!this.service_status) {
    this.service_status = 'active';
  }
  if (!this.service_visibility) {
    this.service_visibility = 'public';
  }
  next();
});

servicesSchema.index({ provider_id: 1, service_status: 1 });

export const Service =
  mongoose.models.Service ||
  mongoose.models.Services ||
  mongoose.model('Service', servicesSchema);

export const Services = Service;

export default Service;

