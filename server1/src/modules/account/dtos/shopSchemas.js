import { z } from 'zod';

const MAX_GALLERY_IMAGES = 12;

const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const createImageSchema = ({ fieldLabel }) =>
  z.string().trim().superRefine((value, ctx) => {
    if (!isValidHttpUrl(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${fieldLabel} must be a valid image URL`
      });
    }
  });

const logoSchema = createImageSchema({
  fieldLabel: 'shopLogo'
});

const bannerSchema = createImageSchema({
  fieldLabel: 'coverBannerImage'
});

const shopGalleryImageSchema = createImageSchema({
  fieldLabel: 'shopImages'
});

const workingDaysSchema = z.union([
  z.enum(['mon_sat', 'mon_sun', 'custom']),
  z.array(z.enum(WEEK_DAYS)).min(1)
]);

const normalizeTaxonomyInput = (value) => {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (Array.isArray(value)) {
    return Array.from(
      new Set(
        value
          .map((item) => String(item || '').trim())
          .filter(Boolean)
      )
    );
  }

  if (typeof value === 'string') {
    if (!value.trim()) {
      return [];
    }

    return Array.from(
      new Set(
        value
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );
  }

  return undefined;
};

export const updateShopSchema = z.object({
  shop_name: z.string().min(2).optional(),
  spaceName: z.string().min(2).optional(),
  shop_logo_url: logoSchema.nullable().optional(),
  shopLogo: logoSchema.nullable().optional(),
  shop_banner_url: bannerSchema.nullable().optional(),
  coverBannerImage: bannerSchema.nullable().optional(),
  shop_description: z.string().optional(),
  shopDescription: z.string().optional(),
  shop_address: z.string().optional(),
  shop_city: z.string().optional(),
  shop_state: z.string().optional(),
  shop_country: z.string().optional(),
  shop_pin_code: z.string().optional(),
  shop_status: z.enum(['active', 'inactive', 'suspended', 'draft']).optional(),
  status: z.enum(['active', 'inactive', 'suspended', 'draft']).optional(),
  shop_visibility: z.enum(['public', 'private']).optional(),
  visibility: z.enum(['public', 'private']).optional(),
  established_year: z.number().int().min(1900).max(2100).optional(),
  establishedYear: z.number().int().min(1900).max(2100).optional(),
  business_email: z.string().email().optional(),
  businessEmail: z.string().email().optional(),
  business_phone: z.string().optional(),
  businessPhone: z.string().optional(),
  customer_support_number: z.string().optional(),
  customerSupportNumber: z.string().optional(),
  shop_images: z
    .array(shopGalleryImageSchema)
    .max(MAX_GALLERY_IMAGES, `Maximum ${MAX_GALLERY_IMAGES} shop images are allowed`)
    .optional(),
  shopImages: z
    .array(shopGalleryImageSchema)
    .max(MAX_GALLERY_IMAGES, `Maximum ${MAX_GALLERY_IMAGES} shop images are allowed`)
    .optional(),
  location_type: z.enum(['online_only', 'physical_store', 'both']).optional(),
  locationType: z.enum(['online_only', 'physical_store', 'both']).optional(),
  categories: z.preprocess(normalizeTaxonomyInput, z.array(z.string())).optional(),
  subcategories: z.preprocess(normalizeTaxonomyInput, z.array(z.string())).optional(),
  store_address: z
    .object({
      country: z.string().optional(),
      state: z.string().optional(),
      city: z.string().optional(),
      pincode: z.string().optional(),
      fullAddress: z.string().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      altitude: z.number().optional(),
      serviceAreas: z.array(z.string()).optional()
    })
    .optional(),
  operating_hours: z
    .object({
      openingTime: z.string().optional(),
      closingTime: z.string().optional(),
      workingDays: workingDaysSchema.optional(),
      holidayMode: z.boolean().optional()
    })
    .optional()
}).transform((data) => {
  const resolvedName = data.shop_name ?? data.spaceName;
  const resolvedLogo = data.shop_logo_url !== undefined ? data.shop_logo_url : data.shopLogo;
  const resolvedBanner = data.shop_banner_url !== undefined ? data.shop_banner_url : data.coverBannerImage;
  const resolvedDesc = data.shop_description !== undefined ? data.shop_description : data.shopDescription;
  const resolvedStatus = data.shop_status || data.status;
  const resolvedVisibility = data.shop_visibility || data.visibility;
  const resolvedEstablishedYear = data.established_year !== undefined ? data.established_year : data.establishedYear;
  const resolvedBusinessEmail = data.business_email || data.businessEmail;
  const resolvedBusinessPhone = data.business_phone || data.businessPhone;
  const resolvedCustomerSupport = data.customer_support_number || data.customerSupportNumber;
  const resolvedShopImages = data.shop_images || data.shopImages;
  const resolvedLocationType = data.location_type || data.locationType;

  return {
    ...data,
    ...(resolvedName ? { shop_name: resolvedName } : {}),
    ...(resolvedLogo !== undefined ? { shop_logo_url: resolvedLogo } : {}),
    ...(resolvedBanner !== undefined ? { shop_banner_url: resolvedBanner } : {}),
    ...(resolvedDesc !== undefined ? { shop_description: resolvedDesc } : {}),
    ...(resolvedStatus ? { shop_status: resolvedStatus } : {}),
    ...(resolvedVisibility ? { shop_visibility: resolvedVisibility } : {}),
    ...(resolvedEstablishedYear !== undefined ? { established_year: resolvedEstablishedYear } : {}),
    ...(resolvedBusinessEmail ? { business_email: resolvedBusinessEmail } : {}),
    ...(resolvedBusinessPhone ? { business_phone: resolvedBusinessPhone } : {}),
    ...(resolvedCustomerSupport ? { customer_support_number: resolvedCustomerSupport } : {}),
    ...(resolvedShopImages ? { shop_images: resolvedShopImages } : {}),
    ...(resolvedLocationType ? { location_type: resolvedLocationType } : {})
  };
});

export const updateShopStatusSchema = z.object({
  status: z.enum(['active', 'inactive'])
});
