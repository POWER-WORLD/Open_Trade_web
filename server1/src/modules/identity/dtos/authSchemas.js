import { z } from 'zod';
import {
  SELLER_CATEGORY_SET,
  SELLER_SUBCATEGORY_SET,
  SPACE_TYPES
} from '../../catalog/entities/sellerTaxonomy.js';

const toArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.trim()) return [value.trim()];
  return [];
};

const splitToValues = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap((item) => splitToValues(item));
  }

  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const normalizeKey = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

const CATEGORY_ALIASES = {
  individual: 'individual_retail',
  company: 'business_seller',
  services: 'local_service'
};

const SUBCATEGORY_ALIASES = {
  'fashion_&_apparel': 'fashion',
  'electronics_&_gadgets': 'electronics',
  'home_&_decor': 'home_decor',
  'beauty_&_personal_care': 'beauty',
  'sports_&_outdoor': 'sports',
  'books_&_stationery': 'books',
  'multi-category_store': 'multi_category',
  'b2b_supplier': 'b2b_supplier',
  'direct-to-consumer_brand': 'd2c_brand',
  'online_courses': 'courses',
  'templates_&_design_assets': 'templates',
  'e-books_&_guides': 'ebooks',
  'home_services_(plumbing,_electrician)': 'home_services',
  'salon_&_spa': 'salon_spa',
  'restaurant_&_cafe': 'restaurant',
  'coaching_&_training': 'coaching',
  'it_&_tech_support': 'it_support',
  'accounting_&_finance': 'accounting',
  'architecture_&_engineering': 'architecture',
  'bpo_/_outsourcing_services': 'bpo_services'
};

const normalizeMultiValues = (value, aliases, fallbackValue = null) => {
  const values = splitToValues(value)
    .map((item) => {
      const normalized = normalizeKey(item);
      return aliases[normalized] || fallbackValue || normalized;
    })
    .filter(Boolean);

  return Array.from(new Set(values));
};

const addInvalidValueIssue = (ctx, path, allowedLabel) => {
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path,
    message: `Invalid value in ${allowedLabel}`
  });
};

const spaceTypeSchema = z.preprocess(
  (value) => {
    if (typeof value !== 'string') {
      return value;
    }

    return value.trim().toLowerCase();
  },
  z.enum(SPACE_TYPES)
);

const passwordSchema = z
  .string()
  .min(8)
  .regex(/[A-Z]/, 'Password must contain uppercase letter')
  .regex(/[a-z]/, 'Password must contain lowercase letter')
  .regex(/[0-9]/, 'Password must contain number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain special character');

const FAMOUS_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'ymail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'zoho.com',
  'zoho.in',
  'proton.me',
  'protonmail.com',
  'protonmail.ch',
  'yandex.com',
  'yandex.ru',
  'mail.com',
  'gmx.com',
  'gmx.net',
  'rediffmail.com',
  'fastmail.com',
  'hushmail.com'
]);

export const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z
    .string()
    .email()
    .refine(
      (val) => {
        const domain = val.split('@')[1]?.toLowerCase().trim();
        return FAMOUS_EMAIL_DOMAINS.has(domain);
      },
      {
        message: 'Only famous email providers (e.g. gmail.com, yahoo.com, outlook.com) are allowed. Temporary domains are not permitted.'
      }
    ),
  phone: z.preprocess(
    (value) => {
      if (typeof value !== 'string') return value;
      const trimmed = value.trim();
      return trimmed === '' ? undefined : trimmed;
    },
    z.string().min(8).optional()
  ),
  password: passwordSchema,
  spaceName: z.string().min(2),
  spaceType: spaceTypeSchema,
  category: z
    .preprocess((value) => normalizeMultiValues(value, CATEGORY_ALIASES), z.array(z.string()))
    .optional(),
  categories: z
    .preprocess((value) => normalizeMultiValues(value, CATEGORY_ALIASES), z.array(z.string()))
    .optional(),
  subcategory: z
    .preprocess((value) => normalizeMultiValues(value, SUBCATEGORY_ALIASES), z.array(z.string()))
    .optional(),
  subcategories: z
    .preprocess((value) => normalizeMultiValues(value, SUBCATEGORY_ALIASES), z.array(z.string()))
    .optional()
}).superRefine((data, ctx) => {
  const categoryValues = Array.from(new Set([...toArray(data.categories), ...toArray(data.category)]));
  if (categoryValues.length === 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['categories'],
      message: 'At least one category is required'
    });
  }

  const hasInvalidCategory = categoryValues.some((value) => !SELLER_CATEGORY_SET.has(value));
  if (hasInvalidCategory) {
    addInvalidValueIssue(ctx, ['categories'], 'categories');
  }

  const subcategoryValues = Array.from(new Set([...toArray(data.subcategories), ...toArray(data.subcategory)]));
  if (subcategoryValues.length > 0) {
    const hasInvalidSubcategory = subcategoryValues.some((value) => !SELLER_SUBCATEGORY_SET.has(value));
    if (hasInvalidSubcategory) {
      addInvalidValueIssue(ctx, ['subcategories'], 'subcategories');
    }
  }
}).transform((data) => {
  const categories = Array.from(new Set([...toArray(data.categories), ...toArray(data.category)]));
  const subcategories = Array.from(new Set([...toArray(data.subcategories), ...toArray(data.subcategory)]));

  const { category, subcategory, ...rest } = data;
  return {
    ...rest,
    categories,
    subcategories
  };
});

export const loginSchema = z.object({
  emailOrPhone: z.string().min(1),
  password: z.string().min(1)
});

export const verifyRegistrationOtpSchema = z
  .object({
    email: z.string().email().optional(),
    phone: z.string().min(8).optional(),
    otp: z.string().length(6).optional(),
    emailOtp: z.string().length(6).optional(),
    phoneOtp: z.string().length(6).optional()
  })
  .superRefine((data, ctx) => {
    const hasEmailOtp = !!data.emailOtp && !!data.email;
    const hasPhoneOtp = !!data.phoneOtp && !!data.phone;
    const hasSingleOtp = !!data.otp && (!!data.email || !!data.phone);

    if (!hasEmailOtp && !hasPhoneOtp && !hasSingleOtp) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'At least one valid verification code (email or phone OTP) must be provided'
      });
    }
  });

export const resendOtpSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().min(8).optional(),
  purpose: z.enum(['registration', 'profile_email_change', 'profile_phone_change']).optional()
});

export const requestContactChangeOtpSchema = z.object({
  type: z.enum(['email', 'phone']),
  newValue: z.string().min(1)
});

export const verifyContactChangeOtpSchema = z.object({
  type: z.enum(['email', 'phone']),
  newValue: z.string().min(1),
  otp: z.string().length(6)
});

export const changePasswordSchema = z
  .object({
    previousPassword: z.string().min(1),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1)
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword']
  });

export const forgotPasswordRequestOtpSchema = z.object({
  email: z.string().email()
});

export const forgotPasswordResetSchema = z
  .object({
    email: z.string().email(),
    otp: z.string().length(6),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1)
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword']
  });
