import { z } from 'zod';

const canonicalIdentifierSchema = z.string().trim().min(1).max(120);
const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const optionalBooleanQuery = z.preprocess((value) => {
  if (typeof value === 'string') {
    const boolStr = value.trim().toLowerCase();
    if (boolStr === 'true') {
      return true;
    }
    if (boolStr === 'false') {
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
  entity_type: z.enum(['product', 'service', 'shop', 'provider', 'generic', 'inquiry']).default('generic'),
  entity_id: z.string().trim().max(180).optional(),
  title: z.string().trim().max(220).optional(),
  subtitle: z.string().trim().max(500).optional(),
  imageUrl: z.string().trim().max(2000).optional(),
  url: z.string().trim().max(2000).optional(),
});

export const conversationsParamsSchema = z.object({
  buyer_id: canonicalIdentifierSchema,
});

export const messagesHistoryParamsSchema = z.object({
  message_conversation_id: z.string().trim().min(1).max(300),
});

export const messagesHistoryQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(120).optional(),
});

export const sendMessageBodySchema = z.preprocess(
  (raw) => {
    if (typeof raw !== 'object' || raw === null) return raw;
    const data = raw as Record<string, unknown>;
    const sender = data.message_sender_id ?? data.sender_id ?? data.senderId;
    const receiver = data.message_receiver_id ?? data.receiver_id ?? data.receiverId;
    const content = data.message_content ?? data.text ?? data.content ?? '';
    const media = data.media ?? data.message_media;
    const clientMsgId = data.client_message_id ?? data.clientMessageId;
    const msgType = data.message_type ?? data.messageType;

    return {
      ...data,
      message_sender_id: sender,
      message_receiver_id: receiver,
      message_content: content,
      media,
      client_message_id: clientMsgId,
      ...(msgType ? { message_type: msgType } : {}),
    };
  },
  z
    .object({
      message_sender_id: canonicalIdentifierSchema,
      message_receiver_id: canonicalIdentifierSchema,
      message_content: z.string().max(4000).optional().default(''),
      message_type: z.enum(['text', 'image', 'file', 'system']).default('text'),
      media: mediaSchema.optional(),
      sender_profile: profileSchema.optional(),
      receiver_profile: profileSchema.optional(),
      context: messageContextSchema.optional(),
      client_message_id: z.string().trim().max(120).optional(),
    })
    .superRefine((value, ctx) => {
    const trimmedText = value.message_content.trim();

    if (!trimmedText && !value.media) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['message_content'],
        message: 'Message content or media is required.',
      });
    }

    if (value.message_sender_id.trim().toUpperCase() === value.message_receiver_id.trim().toUpperCase()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['message_receiver_id'],
        message: 'Sender and receiver must be different.',
      });
    }
  }),
);

export const readConversationParamsSchema = z.object({
  message_conversation_id: z.string().trim().min(1).max(300),
});

export const conversationPreferencesParamsSchema = z.object({
  message_conversation_id: z.string().trim().min(1).max(300),
});

export const conversationPreferencesBodySchema = z
  .object({
    buyer_id: canonicalIdentifierSchema,
    pinned: z.boolean().optional(),
    muted: z.boolean().optional(),
    archived: z.boolean().optional(),
  })
  .refine((value) => value.pinned !== undefined || value.muted !== undefined || value.archived !== undefined, {
    message: 'At least one preference flag is required.',
  });

export const notificationsQuerySchema = z.preprocess(
  (raw) => {
    if (typeof raw !== 'object' || raw === null) return raw;
    const data = raw as Record<string, unknown>;
    return {
      ...data,
      notification_type: data.notification_type ?? data.type,
      notification_is_read: data.notification_is_read ?? data.isRead ?? data.is_read,
    };
  },
  paginationSchema.extend({
    notification_type: z.string().trim().max(120).optional(),
    notification_is_read: optionalBooleanQuery,
    search: z.string().trim().max(120).optional(),
  }),
);

export const notificationParamsSchema = z.object({
  notification_id: z.string().trim().min(1),
});

export const createInternalNotificationBodySchema = z.preprocess(
  (raw) => {
    if (typeof raw !== 'object' || raw === null) return raw;
    const data = raw as Record<string, unknown>;
    const meta = (data.notification_metadata && typeof data.notification_metadata === 'object'
      ? data.notification_metadata
      : data.metadata && typeof data.metadata === 'object'
      ? data.metadata
      : {}) as Record<string, unknown>;

    return {
      ...data,
      notification_type: data.notification_type ?? data.type,
      notification_title: data.notification_title ?? data.title,
      notification_content: data.notification_content ?? data.content ?? data.message ?? data.body,
      otp_code: data.otp_code ?? data.otp ?? meta.otp_code ?? meta.otp,
      agent_id: data.agent_id ?? data.executor_id ?? meta.agent_id ?? meta.executor_id,
      agent_name: data.agent_name ?? data.executor_name ?? meta.agent_name ?? meta.executor_name,
      agent_phone: data.agent_phone ?? data.executor_phone ?? meta.agent_phone ?? meta.executor_phone,
      expires_at: data.expires_at ?? data.expiresAt ?? meta.expires_at ?? meta.expiresAt,
      notification_metadata: meta,
    };
  },
  z
    .object({
      buyer_id: z.string().trim().min(1).max(120).optional(),
      notification_type: z.string().trim().min(1).max(120),
      actor_id: z.string().trim().min(1).max(120).optional(),
      notification_title: z.string().trim().min(1).max(220).optional(),
      notification_content: z.string().trim().min(1).max(2000).optional(),
      entity_type: z.string().trim().min(1).max(120).optional(),
      entity_id: z.string().trim().min(1).max(220).optional(),
      otp_code: z.string().trim().min(4).max(16).optional(),
      order_id: z.string().trim().min(1).max(220).optional(),
      order_number: z.string().trim().min(1).max(120).optional(),
      booking_id: z.string().trim().min(1).max(220).optional(),
      agent_id: z.string().trim().min(1).max(120).optional(),
      agent_name: z.string().trim().min(1).max(180).optional(),
      agent_phone: z.string().trim().min(1).max(40).optional(),
      service_name: z.string().trim().min(1).max(220).optional(),
      expires_at: z.string().trim().min(1).max(80).optional(),
      notification_metadata: z.record(z.string(), z.unknown()).optional(),
    })
    .superRefine((value, ctx) => {
      if (!value.buyer_id && !value.order_id && !value.order_number && !value.booking_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['buyer_id'],
          message: 'Provide buyer_id, order_id, order_number, or booking_id.',
        });
      }

      const normType = value.notification_type.trim().toLowerCase();
      if ((normType === 'delivery_otp' || normType === 'service_otp') && !value.otp_code) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['otp_code'],
          message: 'otp_code is required for delivery_otp and service_otp notifications.',
        });
      }
    }),
);

export const inquiriesQuerySchema = paginationSchema.extend({
  scope: z.enum(['customer', 'seller', 'all']).default('all'),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  search: z.string().trim().max(120).optional(),
});

export const createInquiryBodySchema = z.object({
  buyer_id: canonicalIdentifierSchema,
  seller_id: canonicalIdentifierSchema,
  shop_id: z.string().trim().max(120).optional(),
  target_type: z.enum(['product', 'service', 'shop', 'provider', 'generic']).default('generic'),
  target_id: z.string().trim().max(180).optional(),
  subject: z.string().trim().min(2).max(220),
  message: z.string().trim().min(1).max(4000),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  buyer_profile: z.record(z.string(), z.unknown()).optional(),
  seller_profile: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const inquiryParamsSchema = z.object({
  inquiry_id: z.string().trim().min(1),
});

export const inquiryReplyBodySchema = z.object({
  message_sender_id: canonicalIdentifierSchema,
  message: z.string().trim().min(1).max(4000),
});

export const inquiryStatusBodySchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
});

export type SendMessageBody = z.infer<typeof sendMessageBodySchema>;
export type ConversationPreferencesBody = z.infer<typeof conversationPreferencesBodySchema>;
export type NotificationsQuery = z.infer<typeof notificationsQuerySchema>;
export type CreateInternalNotificationBody = z.infer<typeof createInternalNotificationBodySchema>;
export type InquiriesQuery = z.infer<typeof inquiriesQuerySchema>;
export type CreateInquiryBody = z.infer<typeof createInquiryBodySchema>;
export type InquiryReplyBody = z.infer<typeof inquiryReplyBodySchema>;
