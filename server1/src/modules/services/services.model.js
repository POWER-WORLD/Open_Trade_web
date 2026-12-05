import mongoose from 'mongoose';
import {
  normalizeRequiredCategories,
  normalizeSubcategories
} from '../../shared/utils/taxonomyHelper.js';

const servicesSchema = new mongoose.Schema(
  {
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
    shop_id: {
      type: String,
      default: null,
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
    service_slug: {
      type: String,
      default: null,
      trim: true,
      index: true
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
    categories: {
      type: [String],
      required: true,
      default: ['general'],
      index: true
    },
    subcategories: {
      type: [String],
      required: true,
      default: [],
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
    location: {
      type: mongoose.Schema.Types.Mixed,
      default: ''
    },
    attributes: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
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
  this.categories = normalizeRequiredCategories(this.categories);
  this.subcategories = normalizeSubcategories(this.subcategories);
  next();
});

servicesSchema.index({ provider_id: 1, service_status: 1 });
servicesSchema.index({ provider_id: 1, createdAt: -1 });
servicesSchema.index({ shop_id: 1, service_status: 1 });

export const Service =
  mongoose.models.Service ||
  mongoose.models.Services ||
  mongoose.model('Service', servicesSchema);

export const Services = Service;

export default Service;
