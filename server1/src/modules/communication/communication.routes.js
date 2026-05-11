import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../identity/index.js';
import { asyncHandler } from '../../shared/middleware/asyncHandler.js';
import { validateBody } from '../../shared/middleware/validate.js';

const messageSendSchema = z.object({
  senderId: z.string().trim().min(1).max(120),
  receiverId: z.string().trim().min(1).max(120),
  messageText: z.string().trim().max(4000).optional().default(''),
  messageType: z.enum(['text', 'image', 'file', 'system']).optional().default('text'),
  media: z
    .object({
      url: z.string().trim().min(1).max(1200),
      publicId: z.string().trim().max(300).optional(),
      mimeType: z.string().trim().max(180).optional(),
      size: z.coerce.number().int().min(0).optional(),
      originalName: z.string().trim().max(260).optional(),
      resourceType: z.string().trim().max(80).optional()
    })
    .optional(),
  senderProfile: z
    .object({
      displayName: z.string().trim().max(120).optional(),
      avatar: z.string().trim().max(500).optional(),
      role: z.string().trim().max(60).optional(),
      statusText: z.string().trim().max(180).optional()
    })
    .optional(),
  receiverProfile: z
    .object({
      displayName: z.string().trim().max(120).optional(),
      avatar: z.string().trim().max(500).optional(),
      role: z.string().trim().max(60).optional(),
      statusText: z.string().trim().max(180).optional()
    })
    .optional()
}).refine((payload) => {
  const hasText = Boolean((payload.messageText || '').trim());
  const hasMedia = Boolean(payload.media?.url);
  return hasText || hasMedia;
}, {
  message: 'messageText or media is required',
  path: ['messageText']
});

const markAllNotificationsSchema = z.object({
  type: z.string().trim().max(80).optional()
});

const inquirySchema = z.object({
  customerId: z.string().trim().min(1).max(120).optional(),
  sellerId: z.string().trim().min(1).max(120),
  shopId: z.string().trim().max(120).optional(),
  subject: z.string().trim().min(1).max(220),
  message: z.string().trim().min(1).max(4000),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional().default('open'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional().default('medium'),
  customerProfile: z
    .object({
      displayName: z.string().trim().max(120).optional(),
      avatar: z.string().trim().max(500).optional(),
      role: z.string().trim().max(60).optional(),
      statusText: z.string().trim().max(180).optional()
    })
    .optional(),
  sellerProfile: z
    .object({
      displayName: z.string().trim().max(120).optional(),
      avatar: z.string().trim().max(500).optional(),
      role: z.string().trim().max(60).optional(),
      statusText: z.string().trim().max(180).optional()
    })
    .optional(),
  metadata: z.record(z.any()).optional()
});

const inquiryReplySchema = z.object({
  message: z.string().trim().min(1).max(4000),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional()
});

const inquiryStatusSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed'])
});

export function createMessagesRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/conversations/:userId', asyncHandler(controller.listConversations));
  router.get('/:conversationId', asyncHandler(controller.getConversationMessages));
  router.post('/send', validateBody(messageSendSchema), asyncHandler(controller.sendMessage));
  router.patch('/read/:conversationId', asyncHandler(controller.markConversationRead));
  router.delete('/:conversationId', asyncHandler(controller.deleteConversation));

  return router;
}

export function createNotificationsRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', asyncHandler(controller.listNotifications));
  router.patch('/read-all', validateBody(markAllNotificationsSchema), asyncHandler(controller.markAllNotificationsRead));
  router.patch('/:notificationId/read', asyncHandler(controller.markNotificationRead));

  return router;
}

export function createInquiriesRouter({ controller }) {
  const router = Router();

  router.use(requireAuth);

  router.get('/', asyncHandler(controller.listInquiries));
  router.post('/', validateBody(inquirySchema), asyncHandler(controller.createInquiry));
  router.post('/:inquiryId/reply', validateBody(inquiryReplySchema), asyncHandler(controller.replyInquiry));
  router.patch('/:inquiryId/status', validateBody(inquiryStatusSchema), asyncHandler(controller.updateInquiryStatus));
  router.patch('/:inquiryId/read', asyncHandler(controller.markInquiryRead));

  return router;
}
