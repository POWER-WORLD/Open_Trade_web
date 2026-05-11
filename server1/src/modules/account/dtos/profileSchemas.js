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

const profilePhotoSchema = z.string().superRefine((value, ctx) => {
  if (!isValidHttpUrl(value)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'profilePhoto must be a valid image URL'
    });
  }
});

const httpUrlSchema = z.string().trim().refine((value) => isValidHttpUrl(value), {
  message: 'Value must be a valid http/https URL'
});

const personalSocialMediaLinkSchema = z.object({
  name: z.string().trim().min(1, 'Social media name is required').max(50),
  url: httpUrlSchema
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  profilePhoto: profilePhotoSchema.nullable().optional(),
  emailAddress: z.string().email().optional(),
  phoneNumber: z.string().min(8).optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']).optional(),
  nationality: z.string().optional(),
  alternateContactNumber: z.string().optional(),
  address: z
    .object({
      country: z.string().optional(),
      state: z.string().optional(),
      city: z.string().optional(),
      postalCode: z.string().optional(),
      fullAddressLine: z.string().optional(),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
      altitude: z.number().optional()
    })
    .optional(),
  shortBio: z.string().optional(),
  // Legacy support for old clients that send array of URL strings.
  socialMediaLinks: z.array(httpUrlSchema).max(MAX_PERSONAL_SOCIAL_MEDIA_LINKS).optional(),
  personalSocialMediaLinks: z.array(personalSocialMediaLinkSchema).max(MAX_PERSONAL_SOCIAL_MEDIA_LINKS).optional()
});

const bankAccountSchema = z.object({
  accountHolderName: z.string().min(2),
  bankName: z.string().min(2),
  accountNumber: z.string().min(6),
  ifscCode: z.string().min(4),
  branchName: z.string().min(2),
  accountType: z.enum(['savings', 'current'])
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
    qrCodeImage: z.string().trim().refine((value) => isValidHttpUrl(value), {
      message: 'UPI QR code must be a valid image URL'
    }).optional()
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
