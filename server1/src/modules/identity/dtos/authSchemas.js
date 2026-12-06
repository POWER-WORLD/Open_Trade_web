import { z } from 'zod';
import {
  SPACE_TYPES,
  isValidTaxonomyName,
  normalizeSpaceType
} from '../../catalog/entities/sellerTaxonomy.js';
import { normalizeTaxonomyValues } from '../../../shared/utils/taxonomyHelper.js';

const normalizeKey = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

const CATEGORIES_ALIASES = {
  individual: 'individual_retail',
  company: 'business_seller',
  services: 'local_service'
};

const SUBCATEGORIES_ALIASES = {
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
  const values = normalizeTaxonomyValues(value)
    .map((item) => {
      const normalized = normalizeKey(item);
      return aliases[normalized] || fallbackValue || normalized;
    })
    .filter(Boolean);

  return Array.from(new Set(values));
};

const spaceTypeSchema = z.preprocess(
  (value) => normalizeSpaceType(value),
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

const emailValidation = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .refine(
    (val) => {
      const domain = val.split('@')[1]?.toLowerCase().trim();
      return FAMOUS_EMAIL_DOMAINS.has(domain);
    },
    {
      message: 'Only famous email providers (e.g. gmail.com, yahoo.com, outlook.com) are allowed. Temporary domains are not permitted.'
    }
  );

const phonePreprocessor = z.preprocess(
  (value) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  },
  z.string().min(8).optional()
);

export const registerSchema = z.object({
  seller_full_name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  seller_email: emailValidation,
  seller_phone_number: phonePreprocessor,
  seller_password: passwordSchema,
  shop_name: z.string().trim().min(2, 'Shop name is required (minimum 2 characters)'),
  shop_type: spaceTypeSchema.default('goods'),
  categories: z
    .preprocess((value) => normalizeMultiValues(value, CATEGORIES_ALIASES), z.array(z.string()))
    .refine((val) => val.length > 0, 'At least one entry in categories is required')
    .refine(
      (val) => val.every((item) => isValidTaxonomyName(item)),
      'Each entry in categories must be between 2 and 100 valid characters'
    ),
  subcategories: z
    .preprocess((value) => normalizeMultiValues(value, SUBCATEGORIES_ALIASES), z.array(z.string()))
    .default([])
    .refine(
      (val) => val.every((item) => isValidTaxonomyName(item)),
      'Each entry in subcategories must be between 2 and 100 valid characters'
    )
});

export const loginSchema = z.object({
  emailOrPhone: z.string().min(1).optional(),
  seller_email: z.string().min(1).optional(),
  seller_phone_number: z.string().min(1).optional(),
  password: z.string().min(1).optional(),
  seller_password: z.string().min(1).optional()
}).transform((data) => {
  const emailOrPhone = data.emailOrPhone || data.seller_email || data.seller_phone_number || '';
  const password = data.password || data.seller_password || '';
  return {
    ...data,
    emailOrPhone,
    password
  };
});

export const verifyRegistrationOtpSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().optional(),
    phone: z.string().trim().min(8).optional(),
    pendingToken: z.string().trim().min(1).optional(),
    otp: z.string().trim().length(6).optional(),
    emailOtp: z.string().trim().length(6).optional(),
    phoneOtp: z.string().trim().length(6).optional()
  })
  .superRefine((data, ctx) => {
    const hasEmailOtp = !!data.emailOtp && (!!data.email || !!data.pendingToken);
    const hasPhoneOtp = !!data.phoneOtp && (!!data.phone || !!data.pendingToken);
    const hasSingleOtp = !!data.otp && (!!data.email || !!data.phone || !!data.pendingToken);

    if (!hasEmailOtp && !hasPhoneOtp && !hasSingleOtp) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'At least one valid verification code (email or phone OTP) must be provided'
      });
    }
  });

export const resendOtpSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().optional(),
    phone: z.string().trim().min(8).optional(),
    pendingToken: z.string().trim().min(1).optional(),
    purpose: z.enum(['registration', 'registration_email', 'registration_phone', 'profile_email_change', 'profile_phone_change']).optional()
  })
  .superRefine((data, ctx) => {
    if (!data.email && !data.phone && !data.pendingToken) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'email, phone, or pendingToken is required'
      });
    }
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
