import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

const messageSendSchema = z.object({
  message_sender_id: z.string().trim().min(1).max(120),
  message_receiver_id: z.string().trim().min(1).max(120),
  message_content: z.string().trim().max(4000).optional().default(''),
  message_type: z.enum(['text', 'image', 'file', 'system']).optional().default('text'),
  message_media: z
    .object({
      url: z.string().trim().min(1).max(1200),
      public_id: z.string().trim().max(300).optional(),
      mime_type: z.string().trim().max(180).optional(),
      size: z.coerce.number().int().min(0).optional(),
      original_name: z.string().trim().max(260).optional(),
      resource_type: z.string().trim().max(80).optional()
    })
    .optional(),
  context: z
    .object({
      entity_type: z.enum(['product', 'service', 'shop', 'provider', 'generic', 'inquiry']).optional(),
      entity_id: z.string().trim().max(180).optional(),
      title: z.string().trim().max(220).optional(),
      subtitle: z.string().trim().max(500).optional(),
      image_url: z.string().trim().max(2000).optional(),
      url: z.string().trim().max(2000).optional()
    })
    .optional(),
  sender_profile: z
    .object({
      display_name: z.string().trim().max(120).optional(),
      avatar: z.string().trim().max(500).optional(),
      role: z.string().trim().max(60).optional(),
      status_text: z.string().trim().max(180).optional()
    })
    .optional(),
  receiver_profile: z
    .object({
      display_name: z.string().trim().max(120).optional(),
      avatar: z.string().trim().max(500).optional(),
      role: z.string().trim().max(60).optional(),
      status_text: z.string().trim().max(180).optional()
    })
    .optional()
}).refine((payload) => {
  const hasText = Boolean((payload.message_content || '').trim());
  const hasMedia = Boolean(payload.message_media?.url);
  return hasText || hasMedia;
}, {
  message: 'message_content or message_media is required',
  path: ['message_content']
});

const markAllNotificationsSchema = z.object({
  notification_type: z.string().trim().max(80).optional()
});

const inquirySchema = z.object({
  buyer_id: z.string().trim().min(1).max(120).optional(),
  seller_id: z.string().trim().min(1).max(120),
  shop_id: z.string().trim().max(120).optional(),
  target_type: z.enum(['product', 'service', 'shop', 'provider', 'generic']).optional().default('generic'),
  target_id: z.string().trim().max(180).optional(),
  subject: z.string().trim().min(1).max(220),
  message_content: z.string().trim().min(1).max(4000),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional().default('open'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  buyer_profile: z
    .object({
      display_name: z.string().trim().max(120).optional(),
      avatar: z.string().trim().max(500).optional(),
      role: z.string().trim().max(60).optional(),
      status_text: z.string().trim().max(180).optional()
    })
    .optional(),
  seller_profile: z
    .object({
      display_name: z.string().trim().max(120).optional(),
      avatar: z.string().trim().max(500).optional(),
      role: z.string().trim().max(60).optional(),
      status_text: z.string().trim().max(180).optional()
    })
    .optional(),
  metadata: z.record(z.any()).optional()
});

const inquiryReplySchema = z.object({
  message_content: z.string().trim().min(1).max(4000),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional()
});

const inquiryStatusSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed'])
});

export function createMessagesRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/conversations/:user_id', asyncHandler(controller.listConversations));
  router.get('/:conversation_id', asyncHandler(controller.getConversationMessages));
  router.post('/send', validateBody(messageSendSchema), asyncHandler(controller.sendMessage));
  router.patch('/read/:conversation_id', asyncHandler(controller.markConversationRead));
  router.delete('/:conversation_id', asyncHandler(controller.deleteConversation));

  return router;
}

export function createNotificationsRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', asyncHandler(controller.listNotifications));
  router.patch('/read-all', validateBody(markAllNotificationsSchema), asyncHandler(controller.markAllNotificationsRead));
  router.patch('/:notification_id/read', asyncHandler(controller.markNotificationRead));

  return router;
}

export function createInquiriesRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', asyncHandler(controller.listInquiries));
  router.post('/', validateBody(inquirySchema), asyncHandler(controller.createInquiry));
  router.post('/:inquiry_id/reply', validateBody(inquiryReplySchema), asyncHandler(controller.replyInquiry));
  router.patch('/:inquiry_id/status', validateBody(inquiryStatusSchema), asyncHandler(controller.updateInquiryStatus));
  router.patch('/:inquiry_id/read', asyncHandler(controller.markInquiryRead));

  return router;
}
