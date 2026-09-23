import mongoose from 'mongoose';

const SHOP_STATUSES = ['active', 'inactive', 'suspended', 'archived', 'draft'];
const LOCATION_TYPES = ['online_only', 'physical_store', 'both'];
const SPACE_TYPES = ['goods', 'services', 'hybrid_seller'];

export const toUniqueStringArray = (...values) => {
  const collected = [];
  const seen = new Set();

  const pushValue = (input) => {
    if (Array.isArray(input)) {
      input.forEach(pushValue);
      return;
    }

    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (!trimmed) return;

      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          const parsed = JSON.parse(trimmed);
          pushValue(parsed);
          return;
        } catch {
          // Fall back to treating the value as plain text.
        }
      }

      trimmed
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .forEach((item) => {
          if (!seen.has(item)) {
            seen.add(item);
            collected.push(item);
          }
        });
      return;
    }

    if (input !== null && input !== undefined) {
      const normalized = String(input).trim();
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        collected.push(normalized);
      }
    }
  };

  values.forEach(pushValue);
  return collected;
};

export const normalizeShopTaxonomyFields = ({ categories, category, subcategories, subcategory } = {}) => ({
  categories: toUniqueStringArray(categories, category),
  subcategories: toUniqueStringArray(subcategories, subcategory)
});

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
    // Compatibility mirror fields
    shopId: {
      type: String,
      trim: true
    },
    sellerId: {
      type: String,
      trim: true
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
    categories: { type: [String], default: [] },
    subcategories: { type: [String], default: [] },
    shop_images: { type: [String], default: [] },
    shop_email: { type: String, default: null, trim: true },
    shop_phone_number: { type: String, default: null, trim: true },
    shop_operating_hours: { type: Object, default: {} },
    shop_holiday_mode: { type: Boolean, default: false }
  },
  {
    timestamps: true,
    collection: 'shops',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Pre-save hook to enforce canonical defaults
sellerShopSchema.pre('save', function (next) {
  if (!this.shop_status) {
    this.shop_status = 'active';
  }
  if (!this.shop_visibility) {
    this.shop_visibility = 'public';
  }
  if (!this.sellerId && this.seller_id) {
    this.sellerId = this.seller_id;
  }
  if (!this.shopId && this.shop_id) {
    this.shopId = this.shop_id;
  }
  next();
});

export const SellerShop = mongoose.models.SellerShop || mongoose.model('SellerShop', sellerShopSchema);
