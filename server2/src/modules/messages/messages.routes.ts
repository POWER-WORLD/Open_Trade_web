import { Router } from 'express';

import { requireAuth } from '../../middlewares/auth.middleware';
import {
  createInquiryController,
  deleteConversationController,
  getConversationHistoryController,
  getConversationsController,
  getInquiriesController,
  getNotificationsController,
  markAllNotificationsReadController,
  markConversationReadController,
  markInquiryReadController,
  markNotificationReadController,
  replyInquiryController,
  sendMessageController,
  updateConversationPreferencesController,
  updateInquiryStatusController,
} from './messages.controller';

export const messagesRouter = Router();
export const notificationsRouter = Router();
export const inquiriesRouter = Router();

messagesRouter.use(requireAuth);
notificationsRouter.use(requireAuth);
inquiriesRouter.use(requireAuth);

messagesRouter.get('/conversations/:buyer_id', getConversationsController);
messagesRouter.get('/:message_conversation_id', getConversationHistoryController);
messagesRouter.post('/send', sendMessageController);
messagesRouter.patch('/read/:message_conversation_id', markConversationReadController);
messagesRouter.patch('/conversations/:message_conversation_id/preferences', updateConversationPreferencesController);
messagesRouter.delete('/:message_conversation_id', deleteConversationController);

notificationsRouter.get('/', getNotificationsController);
notificationsRouter.patch('/:notification_id/read', markNotificationReadController);
notificationsRouter.patch('/read-all', markAllNotificationsReadController);

inquiriesRouter.get('/', getInquiriesController);
inquiriesRouter.post('/', createInquiryController);
inquiriesRouter.post('/:inquiry_id/reply', replyInquiryController);
inquiriesRouter.patch('/:inquiry_id/status', updateInquiryStatusController);
inquiriesRouter.patch('/:inquiry_id/read', markInquiryReadController);
