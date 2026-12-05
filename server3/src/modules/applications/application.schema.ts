import { z } from 'zod';
import { normalizeSubcategories, normalizeTaxonomyValues } from '../../utils/taxonomy';

const uploadManifestSchema = z.object({
  type: z.enum(['profile_photo', 'government_id', 'driving_license', 'certification', 'portfolio', 'work_image']),
  label: z.string().trim().min(1),
  fileName: z.string().trim().min(1),
  mimeType: z.string().trim().min(1),
  size: z.coerce.number().int().min(1),
  url: z.string().trim().url(),
  publicId: z.string().trim().min(1).nullable().optional(),
  resourceType: z.string().trim().min(1).nullable().optional(),
  uploadedAt: z.string().trim().datetime().optional(),
});

const baseApplicationSchema = z.object({
  fullName: z.string().trim().min(2),
  phone: z.string().trim().min(6),
  email: z.string().trim().email(),
  address_line_1: z.string().trim().min(3),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  country: z.string().trim().min(2),
  address_pin_code: z.string().trim().min(3),
  emergencyContact: z.string().trim().min(6),
  availability: z.string().trim().min(3),
  uploads: z.array(uploadManifestSchema).default([]),
  shop_id: z.string().trim().min(1, 'Please select a shop to apply to'),
  shop_name: z.string().trim().min(1, 'Shop name is required'),
  seller_id: z.string().trim().optional(),
});

export const deliveryApplicationSchema = baseApplicationSchema.extend({
  previousDeliveryExperience: z.string().trim().min(2),
  preferredDeliveryZones: z.string().trim().min(2),
  languagePreferences: z.string().trim().min(2),
  delivery_vehicle_type: z.string().trim().min(2),
  delivery_vehicle_number: z.string().trim().min(2),
});

export const serviceExecutorApplicationSchema = baseApplicationSchema.extend({
  skills: z.string().trim().min(2),
  yearsOfExperience: z.string().trim().min(1),
  certifications: z.string().trim().min(2),
  categories: z
    .union([z.string(), z.array(z.string())])
    .transform((value) => normalizeTaxonomyValues(value))
    .refine((values) => values.length >= 1, 'At least one category is required'),
  subcategories: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .default([])
    .transform((value) => normalizeSubcategories(value, [])),
  preferredWorkingZones: z.string().trim().min(2),
  previousCompanyDetails: z.string().trim().min(2),
  portfolioNote: z.string().trim().min(2),
});

export const applicationStatusQuerySchema = z.object({
  applicationNumber: z.string().trim().min(1).optional(),
  applicationId: z.string().trim().min(1).optional(),
  identifier: z.string().trim().min(1).optional(),
}).refine((data) => Boolean(data.applicationNumber || data.applicationId || data.identifier), {
  message: 'applicationNumber, applicationId or identifier is required',
  path: ['applicationNumber'],
});

export type UploadManifestInput = z.infer<typeof uploadManifestSchema>;
export type DeliveryApplicationInput = z.infer<typeof deliveryApplicationSchema>;
export type ServiceExecutorApplicationInput = z.infer<typeof serviceExecutorApplicationSchema>;
export type ApplicationStatusQueryInput = z.infer<typeof applicationStatusQuerySchema>;