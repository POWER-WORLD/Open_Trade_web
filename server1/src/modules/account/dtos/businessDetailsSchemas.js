import { z } from 'zod';

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const certificateSchema = z.object({
  certificateName: z.string().optional(),
  providerName: z.string().optional(),
  documentStatus: z.enum(['Pending', 'Verified', 'Rejected', 'Expired']).optional(),
  fileName: z.string().optional(),
  fileType: z.enum(['image', 'pdf']).optional(),
  fileUrl: z.string().optional()
});

export const upsertBusinessDetailsSchema = z
  .record(z.any())
  .superRefine((data, ctx) => {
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
