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

messagesRouter.get('/conversations/:userId', getConversationsController);
messagesRouter.get('/:conversationId', getConversationHistoryController);
messagesRouter.post('/send', sendMessageController);
messagesRouter.patch('/read/:conversationId', markConversationReadController);
messagesRouter.patch('/conversations/:conversationId/preferences', updateConversationPreferencesController);
messagesRouter.delete('/:conversationId', deleteConversationController);

notificationsRouter.get('/', getNotificationsController);
notificationsRouter.patch('/:notificationId/read', markNotificationReadController);
notificationsRouter.patch('/read-all', markAllNotificationsReadController);

inquiriesRouter.get('/', getInquiriesController);
inquiriesRouter.post('/', createInquiryController);
inquiriesRouter.post('/:inquiryId/reply', replyInquiryController);
inquiriesRouter.patch('/:inquiryId/status', updateInquiryStatusController);
inquiriesRouter.patch('/:inquiryId/read', markInquiryReadController);
