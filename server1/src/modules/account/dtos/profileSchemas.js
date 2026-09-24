import { z } from 'zod';

const MAX_PERSONAL_SOCIAL_MEDIA_LINKS = 5;

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const profilePhotoSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (!value) return;
    if (!isValidHttpUrl(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'profilePhoto must be a valid image URL'
      });
    }
  });

const httpUrlSchema = z.string().trim().refine((value) => !value || isValidHttpUrl(value), {
  message: 'Value must be a valid http/https URL'
});

const personalSocialMediaLinkSchema = z.object({
  name: z.string().trim().min(1, 'Social media name is required').max(50),
  url: httpUrlSchema
});

export const updateProfileSchema = z.object({
  seller_full_name: z.string().min(2).optional(),
  seller_profile_image: profilePhotoSchema.nullable().optional(),
  seller_email: z.string().email().optional(),
  seller_phone_number: z.string().min(8).optional(),
  seller_date_of_birth: z.string().optional(),
  seller_gender: z.enum(['male', 'female', 'other', 'non_binary', 'prefer_not_to_say']).optional(),
  seller_nationality: z.string().optional(),
  seller_alternate_contact_number: z.string().optional(),
  seller_short_bio: z.string().optional(),
  seller_social_media_links: z.array(personalSocialMediaLinkSchema).max(MAX_PERSONAL_SOCIAL_MEDIA_LINKS).optional(),
  seller_personal_address: z
    .object({
      address_country: z.string().optional(),
      address_state: z.string().optional(),
      address_city: z.string().optional(),
      address_pin_code: z.string().optional(),
      address_line_1: z.string().optional(),
      address_line_2: z.string().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      altitude: z.number().optional()
    })
    .optional()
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
