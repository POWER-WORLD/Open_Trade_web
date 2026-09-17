import mongoose from 'mongoose';

const SHOP_STATUSES = ['active', 'inactive', 'suspended', 'archived', 'draft'];
const LOCATION_TYPES = ['online_only', 'physical_store', 'both'];
// Recognized spaceType values consumed by buyer2's marketplace mapper.
// 'goods'      → listed as a Shop in the buyer catalog
// 'services'   → listed as a Provider in the buyer catalog
// 'hybrid_seller' → listed as BOTH a Shop AND a Provider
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
    sellerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true
    },
    shopId: {
      type: String,
      required: true,
      unique: true,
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
      trim: true,
      enum: {
        values: SPACE_TYPES,
        message: 'spaceType must be one of: goods | services | hybrid_seller. Got "{VALUE}".'
      }
    },
    // Optional: set by the auth system when the seller completes onboarding
    sellerUserId: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    // URL-safe slug for direct deep-linking from buyer2 shop pages
    slug: {
      type: String,
      default: null,
      trim: true,
      index: true
    },
    // Visibility: 'public' items appear in buyer2; 'private' items are hidden.
    // Defaults to 'public' for all existing documents via sparse default.
    visibility: {
      type: String,
      enum: ['public', 'private'],
      default: 'public',
      index: true
    },
    // Verified flag — set by admin review or email/phone verification completion
    isVerified: {
      type: Boolean,
      default: false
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
    ownerPhotoUrl: {
      type: String,
      default: null
    },
    ownerName: {
      type: String,
      default: null,
      trim: true
    },
    shopImages: {
      type: [String],
      default: []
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
    customerSupportNumber: {
      type: String,
      default: null,
      trim: true
    },
    locationType: {
      type: String,
      enum: LOCATION_TYPES,
      default: 'online_only'
    },
    storeAddress: {
      type: Object,
      default: {}
    },
    operatingHours: {
      type: Object,
      default: {}
    },
    holidayMode: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: SHOP_STATUSES,
      default: 'active',
      index: true
    }
  },
  {
    timestamps: true,
    collection: 'shops'
  }
);

const toPlainObject = (shopLike) => {
  if (!shopLike) return null;
  if (typeof shopLike.toObject === 'function') {
    return shopLike.toObject();
  }
  return shopLike;
};

export const toLegacyShopRow = (shopLike) => {
  const source = toPlainObject(shopLike);
  if (!source) {
    return null;
  }

  const normalizedTaxonomy = normalizeShopTaxonomyFields(source);

  return {
    seller_id: source.sellerId || source.seller_id,
    shop_id: source.shopId || source.shop_id,
    space_name: source.spaceName || source.space_name || '',
    space_type: source.spaceType || source.space_type || '',
    categories: normalizedTaxonomy.categories,
    subcategories: normalizedTaxonomy.subcategories,
    shop_logo_url: source.shopLogoUrl ?? source.shop_logo_url ?? null,
    cover_banner_image_url: source.coverBannerImageUrl ?? source.cover_banner_image_url ?? null,
    owner_photo_url: source.ownerPhotoUrl ?? source.owner_photo_url ?? null,
    owner_name: source.ownerName ?? source.owner_name ?? null,
    shop_images: toUniqueStringArray(source.shopImages ?? source.shop_images),
    shop_description: source.shopDescription ?? source.shop_description ?? null,
    established_year: source.establishedYear ?? source.established_year ?? null,
    business_email: source.businessEmail ?? source.business_email ?? null,
    business_phone: source.businessPhone ?? source.business_phone ?? null,
    customer_support_number: source.customerSupportNumber ?? source.customer_support_number ?? null,
    location_type: source.locationType ?? source.location_type ?? 'online_only',
    store_address: source.storeAddress ?? source.store_address ?? {},
    operating_hours: source.operatingHours ?? source.operating_hours ?? {},
    holiday_mode: source.holidayMode ?? source.holiday_mode ?? false,
    status: source.status || 'active',
    created_at: source.createdAt ?? source.created_at ?? null,
    updated_at: source.updatedAt ?? source.updated_at ?? null
  };
};

export const SellerShop = mongoose.models.SellerShop || mongoose.model('SellerShop', sellerShopSchema);
