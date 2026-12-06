import { z } from 'zod';
import {
  COMPLIANCE_REGISTRY,
  ENTITY_TYPES,
  GST_STATUS_OPTIONS
} from '../config/complianceMatrix.js';

const ENTITY_TYPE_VALUES = ENTITY_TYPES.map((e) => e.value);
const GST_STATUS_VALUES = GST_STATUS_OPTIONS.map((g) => g.value);

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .refine((value) => !value || isValidHttpUrl(value), {
    message: 'File URL must be a valid http/https URL'
  })
  .optional();

const licenseEntrySchema = z.object({
  licenseNumber: z.string().trim().max(80).optional(),
  issuingAuthority: z.string().trim().max(150).optional(),
  issueDate: z.string().trim().max(30).optional(),
  expiryDate: z.string().trim().max(30).optional(),
  noExpiry: z.boolean().optional(),
  fileName: z.string().trim().max(255).optional(),
  fileType: z.enum(['image', 'pdf']).optional(),
  fileUrl: optionalHttpUrlSchema,
  verificationStatus: z.enum(['Pending', 'Verified', 'Rejected', 'Expired']).optional(),
  notes: z.string().trim().max(500).optional()
});

const certificateSchema = z.object({
  certificateName: z.string().optional(),
  providerName: z.string().optional(),
  complianceCode: z.string().trim().max(80).optional(),
  licenseNumber: z.string().trim().max(80).optional(),
  issueDate: z.string().trim().max(30).optional(),
  expiryDate: z.string().trim().max(30).optional(),
  noExpiry: z.boolean().optional(),
  documentStatus: z.enum(['Pending', 'Verified', 'Rejected', 'Expired']).optional(),
  fileName: z.string().optional(),
  fileType: z.enum(['image', 'pdf']).optional(),
  fileUrl: z.string().optional()
});

const authorizedSignatorySchema = z.object({
  name: z.string().trim().max(180).optional(),
  designation: z.string().trim().max(100).optional(),
  pan: z.string().trim().max(20).optional(),
  idProofFileUrl: optionalHttpUrlSchema,
  boardResolutionFileUrl: optionalHttpUrlSchema,
  beneficialOwnerDeclared: z.boolean().optional(),
  beneficialOwnerName: z.string().trim().max(180).optional()
});

export const upsertBusinessDetailsSchema = z
  .record(z.any())
  .superRefine((data, ctx) => {
    if (data.entityType !== undefined && data.entityType !== '' && !ENTITY_TYPE_VALUES.includes(data.entityType)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['entityType'],
        message: 'Invalid business entityType'
      });
    }

    if (data.gstStatus !== undefined && data.gstStatus !== '' && !GST_STATUS_VALUES.includes(data.gstStatus)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['gstStatus'],
        message: 'Invalid gstStatus'
      });
    }

    if (data.authorizedSignatory !== undefined) {
      const sigResult = authorizedSignatorySchema.safeParse(data.authorizedSignatory);
      if (!sigResult.success) {
        sigResult.error.issues.forEach((issue) => {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['authorizedSignatory', ...issue.path],
            message: issue.message
          });
        });
      }
    }

    if ('licenses' in data && data.licenses !== undefined) {
      if (!data.licenses || typeof data.licenses !== 'object' || Array.isArray(data.licenses)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['licenses'],
          message: 'licenses must be an object keyed by compliance code'
        });
      } else {
        Object.entries(data.licenses).forEach(([code, entry]) => {
          const entryResult = licenseEntrySchema.safeParse(entry);
          if (!entryResult.success) {
            entryResult.error.issues.forEach((issue) => {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['licenses', code, ...issue.path],
                message: issue.message
              });
            });
            return;
          }

          const registryDef = COMPLIANCE_REGISTRY[code];
          const numVal = String(entryResult.data.licenseNumber || '').trim();
          if (registryDef?.regex && numVal) {
            const pattern = new RegExp(registryDef.regex);
            if (!pattern.test(numVal)) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['licenses', code, 'licenseNumber'],
                message: `${registryDef.title}: expected format ${registryDef.formatHint}`
              });
            }
          }
        });
      }
    }

    if (!('certificates' in data)) return;

    const certificates = data.certificates;
    if (!Array.isArray(certificates)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['certificates'],
        message: 'certificates must be an array'
      });
      return;
    }

    certificates.forEach((item, index) => {
      const result = certificateSchema.safeParse(item);
      if (!result.success) {
        result.error.issues.forEach((issue) => {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['certificates', index, ...issue.path],
            message: issue.message
          });
        });
        return;
      }

      const certificate = result.data;
      const hasFile = Boolean(certificate.fileName || certificate.fileUrl);
      if (!hasFile) {
        return;
      }

      if (!certificate.certificateName || !String(certificate.certificateName).trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['certificates', index, 'certificateName'],
          message: 'certificateName is required when uploading a certificate file'
        });
      }

      if (!certificate.providerName || !String(certificate.providerName).trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['certificates', index, 'providerName'],
          message: 'providerName is required when uploading a certificate file'
        });
      }

      if (!certificate.fileName || !String(certificate.fileName).trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['certificates', index, 'fileName'],
          message: 'fileName is required when uploading a certificate file'
        });
      }

      if (!certificate.fileType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['certificates', index, 'fileType'],
          message: 'fileType is required when uploading a certificate file'
        });
      }

      if (!certificate.fileUrl || !String(certificate.fileUrl).trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['certificates', index, 'fileUrl'],
          message: 'fileUrl is required when uploading a certificate file'
        });
        return;
      }

      if (!isValidHttpUrl(certificate.fileUrl)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['certificates', index, 'fileUrl'],
          message: 'Certificate fileUrl must be a valid URL'
        });
      }
    });
  });
