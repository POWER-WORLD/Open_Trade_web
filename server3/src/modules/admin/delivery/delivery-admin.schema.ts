import { z } from 'zod';

// Delivery Agent Application Schemas
export const deliveryApplicationApprovalSchema = z
  .object({
    applicationId: z.string().trim().min(1),
    assignedRegions: z.array(z.string().min(1)).optional().default(['Central Zone']),
    password: z.string().min(6).optional(),
    tempPassword: z.string().min(6).optional(),
    reviewNotes: z.string().optional(),
  })
  .refine((data) => Boolean(data.password || data.tempPassword), {
    message: 'password or tempPassword is required (min 6 characters)',
    path: ['tempPassword'],
  });

export const deliveryApplicationRejectionSchema = z.object({
  applicationId: z.string().trim().min(1),
  reason: z.string().trim().min(5),
  resubmissionRequiredFor: z.array(z.string()).optional(),
});

export const deliveryApplicationResubmissionSchema = z.object({
  applicationId: z.string().trim().min(1),
});

export const deliveryAgentUpdateSchema = z.object({
  employeeId: z.string().trim().min(1),
  status: z.enum(['active', 'suspended', 'blocked', 'unavailable']).optional(),
  assignedRegions: z.array(z.string()).optional(),
  reviewNotes: z.string().optional(),
});

export const deliveryAgentPasswordResetSchema = z.object({
  employeeId: z.string().trim().min(1),
  newPassword: z.string().min(8),
});

export const deliveryAssignmentSchema = z.object({
  order_id: z.string().trim().min(1),
  employeeId: z.string().trim().min(1),
  pickupAddress: z.string().trim().min(5),
  deliveryAddress: z.string().trim().min(5),
  customerName: z.string().trim().min(2),
  customerPhone: z.string().trim().min(10),
  isCOD: z.boolean(),
  codAmount: z.number().optional(),
});

export const deliveryAssignmentReassignSchema = z.object({
  assignmentId: z.string().trim().min(1),
  newEmployeeId: z.string().trim().min(1),
});

export type DeliveryApplicationApprovalInput = z.infer<typeof deliveryApplicationApprovalSchema>;
export type DeliveryApplicationRejectionInput = z.infer<typeof deliveryApplicationRejectionSchema>;
export type DeliveryApplicationResubmissionInput = z.infer<typeof deliveryApplicationResubmissionSchema>;
export type DeliveryAgentUpdateInput = z.infer<typeof deliveryAgentUpdateSchema>;
export type DeliveryAgentPasswordResetInput = z.infer<typeof deliveryAgentPasswordResetSchema>;
export type DeliveryAssignmentInput = z.infer<typeof deliveryAssignmentSchema>;
export type DeliveryAssignmentReassignInput = z.infer<typeof deliveryAssignmentReassignSchema>;
