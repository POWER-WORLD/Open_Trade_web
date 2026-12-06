import mongoose from 'mongoose';
import {
  normalizeEntityTaxonomy,
  normalizeRequiredCategories,
  normalizeSubcategories,
  normalizeTaxonomyValues
} from '../../../shared/utils/taxonomyHelper.js';

const SHOP_STATUSES = ['active', 'inactive', 'suspended', 'archived', 'draft'];
const LOCATION_TYPES = ['online_only', 'physical_store', 'both'];
const SPACE_TYPES = ['goods', 'services', 'hybrid_seller'];

export { normalizeTaxonomyValues };

export const normalizeShopTaxonomyFields = ({ categories, subcategories } = {}) =>
  normalizeEntityTaxonomy({ categories, subcategories });

const sellerShopSchema = new mongoose.Schema(
  {
    // Canonical field names (SSOT)
    shop_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    seller_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    user_id: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    shop_name: {
      type: String,
      required: true,
      trim: true
    },
    shop_slug: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    shop_logo_url: {
      type: String,
      default: null
    },
    shop_banner_url: {
      type: String,
      default: null
    },
    seller_full_name: {
      type: String,
      default: null,
      trim: true
    },
    seller_profile_image: {
      type: String,
      default: null
    },
    shop_description: {
      type: String,
      default: null
    },
    shop_address: {
      type: String,
      default: ''
    },
    shop_city: {
      type: String,
      default: ''
    },
    shop_state: {
      type: String,
      default: ''
    },
    shop_country: {
      type: String,
      default: 'India'
    },
    shop_pin_code: {
      type: String,
      default: ''
    },
    shop_status: {
      type: String,
      enum: SHOP_STATUSES,
      default: 'active',
      index: true
    },
    shop_visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true
    },
    shop_type: {
      type: String,
      default: 'goods',
      trim: true,
      enum: {
        values: SPACE_TYPES,
        message: 'shop_type must be one of: goods | services | hybrid_seller. Got "{VALUE}".'
      }
    },
    categories: { type: [String], required: true, default: ['general'], index: true },
    subcategories: { type: [String], required: true, default: [], index: true },
    shop_images: { type: [String], default: [] },
    shop_email: { type: String, default: null, trim: true },
    business_email: { type: String, default: null, trim: true },
    shop_phone_number: { type: String, default: null, trim: true },
    business_phone: { type: String, default: null, trim: true },
    alternate_business_phone: { type: String, default: null, trim: true },
    customer_support_number: { type: String, default: null, trim: true },
    customer_support_numbers: {
      type: [
        {
          _id: false,
          label: { type: String, default: '', trim: true },
          number: { type: String, required: true, trim: true }
        }
      ],
      default: []
    },
    business_social_links: {
      type: [
        {
          _id: false,
          name: { type: String, required: true, trim: true },
          url: { type: String, required: true, trim: true }
        }
      ],
      default: []
    },
    location_type: { type: String, default: 'online_only' },
    established_year: { type: Number, default: null },
    store_address: { type: Object, default: {} },
    shop_operating_hours: { type: Object, default: {} },
    shop_holiday_mode: { type: Boolean, default: false }
  },
  {
    timestamps: true,
    collection: 'shops',
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    strict: false
  }
);

const normalizeTypeVal = (type) => {
  if (!type) return 'goods';
  const val = String(type).trim().toLowerCase();
  if (['goods', 'good', 'goods_seller', 'product', 'products'].includes(val)) return 'goods';
  if (['services', 'service', 'service_seller', 'service_provider'].includes(val)) return 'services';
  if (['hybrid', 'hybrid_seller'].includes(val)) return 'hybrid_seller';
  return 'goods';
};

// Pre-save hook to enforce canonical defaults
sellerShopSchema.pre('save', function (next) {
  this.shop_type = normalizeTypeVal(this.shop_type);

  if (!this.shop_status) {
    this.shop_status = 'active';
  }

  if (!this.shop_visibility) {
    this.shop_visibility = 'public';
  }

  this.categories = normalizeRequiredCategories(this.categories);
  this.subcategories = normalizeSubcategories(this.subcategories);

  next();
});

export const SellerShop = mongoose.models.SellerShop || mongoose.model('SellerShop', sellerShopSchema);

