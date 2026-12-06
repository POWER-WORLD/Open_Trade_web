import { z } from 'zod';

const MAX_PERSONAL_SOCIAL_LINKS = 5;
const MAX_BIO_LENGTH = 500;
const GENDER_VALUES = ['male', 'female', 'non_binary', 'prefer_not_to_say', 'other', ''];

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const normalizeDateOfBirthInput = (value) => {
  if (value === null || value === undefined) return value;
  const trimmed = String(value).trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) return trimmed.slice(0, 10);
  return trimmed;
};

const isValidDateOfBirth = (value) => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (year < 1900) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  return value <= todayIso;
};

const profilePhotoSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (!value) return;
    if (!isValidHttpUrl(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'seller_profile_image must be a valid image URL'
      });
    }
  });

const dateOfBirthSchema = z.preprocess(
  normalizeDateOfBirthInput,
  z
    .string()
    .refine(isValidDateOfBirth, {
      message: 'seller_date_of_birth must be a valid past/present date in YYYY-MM-DD format'
    })
    .nullable()
    .optional()
);

const genderSchema = z.enum(GENDER_VALUES).nullable().optional();

const nationalitySchema = z
  .string()
  .trim()
  .max(80, 'Nationality must be at most 80 characters')
  .refine((value) => value === '' || value.length >= 2, {
    message: 'Nationality must be at least 2 characters'
  })
  .nullable()
  .optional();

const httpUrlSchema = z.string().trim().refine((value) => !value || isValidHttpUrl(value), {
  message: 'Value must be a valid http/https URL'
});

const personalSocialLinkSchema = z.object({
  name: z.string().trim().min(1, 'Social media name is required').max(50),
  url: httpUrlSchema
});

const optionalPhoneStringSchema = z
  .string()
  .trim()
  .max(30)
  .refine((value) => value === '' || value.length >= 8, {
    message: 'Alternate contact number must be at least 8 characters'
  })
  .nullable()
  .optional();

export const updateProfileSchema = z
  .object({
    seller_full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(180).optional(),
    seller_profile_image: profilePhotoSchema.nullable().optional(),
    seller_email: z.string().trim().toLowerCase().email().optional(),
    seller_phone_number: z.string().trim().min(8).optional(),
    seller_date_of_birth: dateOfBirthSchema,
    date_of_birth: dateOfBirthSchema,
    dob: dateOfBirthSchema,
    seller_gender: genderSchema,
    gender: genderSchema,
    seller_nationality: nationalitySchema,
    nationality: nationalitySchema,
    seller_alternate_contact_number: optionalPhoneStringSchema,
    alternate_contact_number: optionalPhoneStringSchema,
    seller_short_bio: z.string().trim().max(MAX_BIO_LENGTH, `Bio must be at most ${MAX_BIO_LENGTH} characters`).nullable().optional(),
    short_bio: z.string().trim().max(MAX_BIO_LENGTH, `Bio must be at most ${MAX_BIO_LENGTH} characters`).nullable().optional(),
    personal_social_links: z.array(personalSocialLinkSchema).max(MAX_PERSONAL_SOCIAL_LINKS).optional(),
    seller_social_media_links: z.array(personalSocialLinkSchema).max(MAX_PERSONAL_SOCIAL_LINKS).optional(),
    seller_personal_address: z
      .object({
        address_country: z.string().trim().optional(),
        address_state: z.string().trim().optional(),
        address_city: z.string().trim().optional(),
        address_pin_code: z.string().trim().optional(),
        address_line_1: z.string().trim().optional(),
        address_line_2: z.string().trim().optional(),
        latitude: z.number().optional(),
        longitude: z.number().optional(),
        altitude: z.number().optional()
      })
      .optional()
  })
  .transform((data) => {
    const resolvedDateOfBirth =
      data.seller_date_of_birth !== undefined
        ? data.seller_date_of_birth
        : data.date_of_birth !== undefined
          ? data.date_of_birth
          : data.dob;
    const resolvedGender =
      data.seller_gender !== undefined ? data.seller_gender : data.gender;
    const resolvedNationality =
      data.seller_nationality !== undefined ? data.seller_nationality : data.nationality;
    const resolvedAlternateContact =
      data.seller_alternate_contact_number !== undefined
        ? data.seller_alternate_contact_number
        : data.alternate_contact_number;
    const resolvedBio =
      data.seller_short_bio !== undefined ? data.seller_short_bio : data.short_bio;
    const resolvedSocialLinks =
      data.personal_social_links !== undefined
        ? data.personal_social_links
        : data.seller_social_media_links;

    return {
      ...data,
      ...(resolvedDateOfBirth !== undefined ? { seller_date_of_birth: resolvedDateOfBirth } : {}),
      ...(resolvedGender !== undefined ? { seller_gender: resolvedGender } : {}),
      ...(resolvedNationality !== undefined ? { seller_nationality: resolvedNationality } : {}),
      ...(resolvedAlternateContact !== undefined
        ? { seller_alternate_contact_number: resolvedAlternateContact }
        : {}),
      ...(resolvedBio !== undefined ? { seller_short_bio: resolvedBio } : {}),
      ...(resolvedSocialLinks !== undefined
        ? {
            personal_social_links: resolvedSocialLinks,
            seller_social_media_links: resolvedSocialLinks
          }
        : {})
    };
  });

const bankAccountSchema = z.object({
  accountHolderName: z.string().min(2),
  bankName: z.string().min(2),
  accountNumber: z.string().min(6),
  ifscCode: z.string().min(4),
  branchName: z.string().min(2),
  accountType: z.enum(['savings', 'current', 'businessSavings', 'businessCurrent'])
});

const paypalSchema = z
  .object({
    accountHolderName: z.string().min(2).optional(),
    paypalId: z.string().email().optional()
  })
  .optional();

const upiSchema = z
  .object({
    idHolderName: z.string().min(2).optional(),
    upiId: z.string().min(3).optional(),
    qrCodeImage: z
      .string()
      .trim()
      .refine((value) => !value || isValidHttpUrl(value), {
        message: 'UPI QR code must be a valid image URL'
      })
      .optional()
  })
  .optional();

export const updatePaymentDetailsSchema = z.object({
  bankAccounts: z
    .array(bankAccountSchema)
    .min(1, 'At least one bank account is required')
    .max(2, 'Maximum two bank accounts are allowed'),
  upi: upiSchema,
  paypal: paypalSchema
});
