import { z } from 'zod';
import { normalizeTaxonomyValues } from '../../../shared/utils/taxonomyHelper.js';

const MAX_GALLERY_IMAGES = 12;
const MAX_BUSINESS_SOCIAL_LINKS = 8;
const MAX_CUSTOMER_SUPPORT_NUMBERS = 10;

const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const httpUrlSchema = z.string().trim().refine((value) => !value || isValidHttpUrl(value), {
  message: 'Value must be a valid http/https URL'
});

const businessSocialLinkSchema = z.object({
  name: z.string().trim().min(1, 'Social media name is required').max(50),
  url: httpUrlSchema
});

const customerSupportNumberEntrySchema = z.union([
  z.string().trim().min(6, 'Support phone number must be at least 6 characters').max(30),
  z.object({
    label: z.string().trim().max(60).optional().default(''),
    number: z.string().trim().min(6, 'Support phone number must be at least 6 characters').max(30)
  })
]);

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(30)
  .refine((value) => value === '' || value.length >= 8, {
    message: 'Phone number must be at least 8 characters'
  })
  .nullable()
  .optional();

const optionalBusinessEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine((value) => value === '' || z.string().email().safeParse(value).success, {
    message: 'business_email must be a valid email address'
  })
  .nullable()
  .optional();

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
  return normalizeTaxonomyValues(value);
};

export const updateShopSchema = z.object({
  shop_name: z.string().min(2).optional(),
  shop_slug: z.string().optional(),
  shop_logo_url: logoSchema.nullable().optional(),
  shop_banner_url: bannerSchema.nullable().optional(),
  shop_description: z.string().optional(),
  shop_address: z.string().optional(),
  shop_city: z.string().optional(),
  shop_state: z.string().optional(),
  shop_country: z.string().optional(),
  shop_pin_code: z.string().optional(),
  shop_status: z.enum(['active', 'inactive', 'suspended', 'draft']).optional(),
  shop_visibility: z.enum(['public', 'private']).optional(),
  shop_type: z.enum(['goods', 'services', 'hybrid_seller']).optional(),
  established_year: z.coerce.number().int().min(1800).max(2100).nullable().optional(),
  business_email: optionalBusinessEmailSchema,
  business_phone: optionalPhoneSchema,
  alternate_business_phone: optionalPhoneSchema,
  customer_support_number: z.string().trim().max(30).nullable().optional(),
  customer_support_numbers: z
    .array(customerSupportNumberEntrySchema)
    .max(MAX_CUSTOMER_SUPPORT_NUMBERS, `Maximum ${MAX_CUSTOMER_SUPPORT_NUMBERS} customer support numbers are allowed`)
    .optional(),
  business_social_links: z
    .array(businessSocialLinkSchema)
    .max(MAX_BUSINESS_SOCIAL_LINKS, `Maximum ${MAX_BUSINESS_SOCIAL_LINKS} business social links are allowed`)
    .optional(),
  shop_images: z
    .array(shopGalleryImageSchema)
    .max(MAX_GALLERY_IMAGES, `Maximum ${MAX_GALLERY_IMAGES} shop images are allowed`)
    .optional(),
  location_type: z.enum(['online_only', 'physical_store', 'both']).optional(),
  categories: z.preprocess(normalizeTaxonomyInput, z.array(z.string()).min(1, 'At least one entry in categories is required')).optional(),
  subcategories: z.preprocess(normalizeTaxonomyInput, z.array(z.string())).optional(),
  store_address: z
    .object({
      country: z.string().optional(),
      state: z.string().optional(),
      city: z.string().optional(),
      shop_pin_code: z.string().optional(),
      shopPinCode: z.string().optional(),
      fullAddress: z.string().optional(),
      full_address: z.string().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      altitude: z.number().optional(),
      serviceAreas: z.array(z.string()).optional(),
      service_areas: z.array(z.string()).optional()
    })
    .optional(),
  storeAddress: z
    .object({
      country: z.string().optional(),
      state: z.string().optional(),
      city: z.string().optional(),
      shop_pin_code: z.string().optional(),
      shopPinCode: z.string().optional(),
      fullAddress: z.string().optional(),
      full_address: z.string().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      altitude: z.number().optional(),
      serviceAreas: z.array(z.string()).optional(),
      service_areas: z.array(z.string()).optional()
    })
    .optional(),
  operating_hours: z
    .object({
      openingTime: z.string().optional(),
      closingTime: z.string().optional(),
      workingDays: workingDaysSchema.optional(),
      holidayMode: z.boolean().optional(),
      opening_time: z.string().optional(),
      closing_time: z.string().optional(),
      working_days: workingDaysSchema.optional(),
      holiday_mode: z.boolean().optional()
    })
    .optional(),
  operatingHours: z
    .object({
      openingTime: z.string().optional(),
      closingTime: z.string().optional(),
      workingDays: workingDaysSchema.optional(),
      holidayMode: z.boolean().optional(),
      opening_time: z.string().optional(),
      closing_time: z.string().optional(),
      working_days: workingDaysSchema.optional(),
      holiday_mode: z.boolean().optional()
    })
    .optional()
}).transform((data) => ({
  ...data,
  store_address: data.store_address || data.storeAddress,
  operating_hours: data.operating_hours || data.operatingHours
}));

export const updateShopStatusSchema = z.object({
  shop_status: z.enum(['active', 'inactive']).optional(),
  status: z.enum(['active', 'inactive']).optional()
}).transform((data) => {
  const resolved = data.shop_status || data.status || 'active';
  return {
    shop_status: resolved,
    status: resolved
  };
});
