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
  spaceName: z.string().min(2).optional(),
  shopLogo: logoSchema.nullable().optional(),
  coverBannerImage: bannerSchema.nullable().optional(),
  shopDescription: z.string().optional(),
  establishedYear: z.number().int().min(1900).max(2100).optional(),
  businessEmail: z.string().email().optional(),
  businessPhone: z.string().optional(),
  customerSupportNumber: z.string().optional(),
  shopImages: z
    .array(shopGalleryImageSchema)
    .max(MAX_GALLERY_IMAGES, `Maximum ${MAX_GALLERY_IMAGES} shop images are allowed`)
    .optional(),
  locationType: z.enum(['online_only', 'physical_store', 'both']).optional(),
  category: z.preprocess(normalizeTaxonomyInput, z.array(z.string())).optional(),
  categories: z.preprocess(normalizeTaxonomyInput, z.array(z.string())).optional(),
  subcategory: z.preprocess(normalizeTaxonomyInput, z.array(z.string())).optional(),
  subcategories: z.preprocess(normalizeTaxonomyInput, z.array(z.string())).optional(),
  storeAddress: z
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
  operatingHours: z
    .object({
      openingTime: z.string().optional(),
      closingTime: z.string().optional(),
      workingDays: workingDaysSchema.optional(),
      holidayMode: z.boolean().optional()
    })
    .optional()
}).transform((data) => {
  const hasCategoryInput = data.category !== undefined || data.categories !== undefined;
  const hasSubcategoryInput = data.subcategory !== undefined || data.subcategories !== undefined;

  const mergedCategories = Array.from(new Set([...(data.categories || []), ...(data.category || [])]));
  const mergedSubcategories = Array.from(new Set([...(data.subcategories || []), ...(data.subcategory || [])]));

  const { category, categories, subcategory, subcategories, ...rest } = data;

  return {
    ...rest,
    ...(hasCategoryInput ? { categories: mergedCategories } : {}),
    ...(hasSubcategoryInput ? { subcategories: mergedSubcategories } : {})
  };
});

export const updateShopStatusSchema = z.object({
  status: z.enum(['active', 'inactive'])
});
