import { z } from 'zod';

const normalizedString = z.string().trim().min(1).max(120);
const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const optionalBooleanQuery = z.preprocess((value) => {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') {
      return true;
    }
    if (normalized === 'false') {
      return false;
    }
  }

  return value;
}, z.boolean().optional());

const profileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(180).optional(),
    avatar: z.string().trim().max(1200).optional(),
    role: z.string().trim().max(80).optional(),
    statusText: z.string().trim().max(240).optional(),
  })
  .partial();

const mediaSchema = z.object({
  url: z.string().trim().url().max(2000),
  publicId: z.string().trim().max(500).optional(),
  mimeType: z.string().trim().max(160).optional(),
  size: z.coerce.number().min(0).optional(),
  originalName: z.string().trim().max(300).optional(),
  resourceType: z.string().trim().max(80).optional(),
});

const messageContextSchema = z.object({
  entityType: z.enum(['product', 'service', 'shop', 'provider', 'generic', 'inquiry']).default('generic'),
  entityId: z.string().trim().max(180).optional(),
  title: z.string().trim().max(220).optional(),
  subtitle: z.string().trim().max(500).optional(),
  imageUrl: z.string().trim().max(2000).optional(),
  url: z.string().trim().max(2000).optional(),
});

export const conversationsParamsSchema = z.object({
  userId: normalizedString,
});

export const messagesHistoryParamsSchema = z.object({
  conversationId: z.string().trim().min(1).max(300),
});

export const messagesHistoryQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(120).optional(),
});

export const sendMessageBodySchema = z
  .object({
    senderId: normalizedString,
    receiverId: normalizedString,
    messageText: z.string().max(4000).optional().default(''),
    messageType: z.enum(['text', 'image', 'file', 'system']).default('text'),
    media: mediaSchema.optional(),
    senderProfile: profileSchema.optional(),
    receiverProfile: profileSchema.optional(),
    context: messageContextSchema.optional(),
    clientMessageId: z.string().trim().max(120).optional(),
  })
  .superRefine((value, ctx) => {
    const trimmedText = value.messageText.trim();

    if (!trimmedText && !value.media) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['messageText'],
        message: 'Message text or media is required.',
      });
    }

    if (value.senderId.trim().toUpperCase() === value.receiverId.trim().toUpperCase()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['receiverId'],
        message: 'Sender and receiver must be different.',
      });
    }
  });

export const readConversationParamsSchema = z.object({
  conversationId: z.string().trim().min(1).max(300),
});

export const conversationPreferencesParamsSchema = z.object({
  conversationId: z.string().trim().min(1).max(300),
});

export const conversationPreferencesBodySchema = z
  .object({
    actorId: normalizedString,
    pinned: z.boolean().optional(),
    muted: z.boolean().optional(),
    archived: z.boolean().optional(),
  })
  .refine((value) => value.pinned !== undefined || value.muted !== undefined || value.archived !== undefined, {
    message: 'At least one preference flag is required.',
  });

export const notificationsQuerySchema = paginationSchema.extend({
  type: z.string().trim().max(120).optional(),
  isRead: optionalBooleanQuery,
  search: z.string().trim().max(120).optional(),
});

export const notificationParamsSchema = z.object({
  notificationId: z.string().trim().min(1),
});

export const inquiriesQuerySchema = paginationSchema.extend({
  scope: z.enum(['customer', 'seller', 'all']).default('all'),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  search: z.string().trim().max(120).optional(),
});

export const createInquiryBodySchema = z.object({
  customerId: normalizedString,
  sellerId: normalizedString,
  shopId: z.string().trim().max(120).optional(),
  targetType: z.enum(['product', 'service', 'shop', 'provider', 'generic']).default('generic'),
  targetId: z.string().trim().max(180).optional(),
  subject: z.string().trim().min(2).max(220),
  message: z.string().trim().min(1).max(4000),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  customerProfile: z.record(z.string(), z.unknown()).optional(),
  sellerProfile: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const inquiryParamsSchema = z.object({
  inquiryId: z.string().trim().min(1),
});

export const inquiryReplyBodySchema = z.object({
  senderId: normalizedString,
  message: z.string().trim().min(1).max(4000),
});

export const inquiryStatusBodySchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
});

export type SendMessageBody = z.infer<typeof sendMessageBodySchema>;
export type ConversationPreferencesBody = z.infer<typeof conversationPreferencesBodySchema>;
export type NotificationsQuery = z.infer<typeof notificationsQuerySchema>;
export type InquiriesQuery = z.infer<typeof inquiriesQuerySchema>;
export type CreateInquiryBody = z.infer<typeof createInquiryBodySchema>;
export type InquiryReplyBody = z.infer<typeof inquiryReplyBodySchema>;
