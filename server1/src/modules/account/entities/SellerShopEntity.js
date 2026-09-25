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
    spaceName: {
      type: String,
      trim: true
    },
    space_name: {
      type: String,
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
    coverBannerImageUrl: {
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
    ownerPhotoUrl: {
      type: String,
      default: null
    },
    shop_description: {
      type: String,
      default: null
    },
    spaceDescription: {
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
    status: {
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
    space_type: {
      type: String,
      default: 'goods',
      trim: true,
      enum: {
        values: SPACE_TYPES,
        message: 'space_type must be one of: goods | services | hybrid_seller. Got "{VALUE}".'
      }
    },
    spaceType: {
      type: String,
      default: 'goods',
      trim: true,
      enum: {
        values: SPACE_TYPES,
        message: 'spaceType must be one of: goods | services | hybrid_seller. Got "{VALUE}".'
      }
    },
    categories: { type: [String], default: [] },
    subcategories: { type: [String], default: [] },
    shop_images: { type: [String], default: [] },
    shop_email: { type: String, default: null, trim: true },
    business_email: { type: String, default: null, trim: true },
    businessEmail: { type: String, default: null, trim: true },
    shop_phone_number: { type: String, default: null, trim: true },
    business_phone: { type: String, default: null, trim: true },
    businessPhone: { type: String, default: null, trim: true },
    customer_support_number: { type: String, default: null, trim: true },
    customerSupportNumber: { type: String, default: null, trim: true },
    location_type: { type: String, default: 'online_only' },
    locationType: { type: String, default: 'online_only' },
    established_year: { type: Number, default: null },
    establishedYear: { type: Number, default: null },
    store_address: { type: Object, default: {} },
    storeAddress: { type: Object, default: {} },
    shop_operating_hours: { type: Object, default: {} },
    operating_hours: { type: Object, default: {} },
    operatingHours: { type: Object, default: {} },
    shop_holiday_mode: { type: Boolean, default: false },
    holiday_mode: { type: Boolean, default: false },
    holidayMode: { type: Boolean, default: false }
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

// Pre-save hook to enforce canonical defaults and synchronize mirror fields
sellerShopSchema.pre('save', function (next) {
  const normalizedType = normalizeTypeVal(this.shop_type || this.space_type || this.spaceType);
  this.shop_type = normalizedType;
  this.space_type = normalizedType;
  this.spaceType = normalizedType;

  const resolvedName = this.shop_name || this.spaceName || this.space_name;
  if (resolvedName) {
    this.shop_name = resolvedName;
    this.spaceName = resolvedName;
    this.space_name = resolvedName;
  }

  const resolvedStatus = this.shop_status || this.status || 'active';
  this.shop_status = resolvedStatus;
  this.status = resolvedStatus;

  if (!this.shop_visibility) {
    this.shop_visibility = 'public';
  }
  if (!this.sellerId && this.seller_id) {
    this.sellerId = this.seller_id;
  }
  if (!this.seller_id && this.sellerId) {
    this.seller_id = this.sellerId;
  }
  if (!this.shopId && this.shop_id) {
    this.shopId = this.shop_id;
  }
  if (!this.shop_id && this.shopId) {
    this.shop_id = this.shopId;
  }

  const resolvedEmail = this.business_email || this.businessEmail || this.shop_email;
  if (resolvedEmail) {
    this.business_email = resolvedEmail;
    this.businessEmail = resolvedEmail;
    this.shop_email = resolvedEmail;
  }

  const resolvedPhone = this.business_phone || this.businessPhone || this.shop_phone_number;
  if (resolvedPhone) {
    this.business_phone = resolvedPhone;
    this.businessPhone = resolvedPhone;
    this.shop_phone_number = resolvedPhone;
  }

  next();
});

export const SellerShop = mongoose.models.SellerShop || mongoose.model('SellerShop', sellerShopSchema);

