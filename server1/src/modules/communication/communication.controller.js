import { emitMessageCreatedEvent, emitMessageReadEvent } from './communication.socket.js';

export class CommunicationController {
  constructor({ communicationService }) {
    this.communicationService = communicationService;
  }

  listConversations = async (req, res) => {
    const result = await this.communicationService.listConversations({
      auth: req.auth,
      requestedUserId: req.params.userId
    });

    return res.json(result);
  };

  getConversationMessages = async (req, res) => {
    const result = await this.communicationService.getConversationMessages({
      auth: req.auth,
      conversationId: req.params.conversationId,
      page: req.query.page,
      limit: req.query.limit
    });

    return res.json(result);
  };

  sendMessage = async (req, res) => {
    const result = await this.communicationService.sendMessage({
      auth: req.auth,
      payload: req.body
    });

    emitMessageCreatedEvent({
      conversation: result.conversation,
      messageItem: result.messageItem
    });

    return res.status(201).json(result);
  };

  markConversationRead = async (req, res) => {
    const result = await this.communicationService.markConversationRead({
      auth: req.auth,
      conversationId: req.params.conversationId
    });

    emitMessageReadEvent({
      conversationId: req.params.conversationId,
      readerId: req.auth?.seller_id || req.auth?.user_id || '',
      updatedCount: result.updatedCount
    });

    return res.json(result);
  };

  deleteConversation = async (req, res) => {
    const result = await this.communicationService.deleteConversation({
      auth: req.auth,
      conversationId: req.params.conversationId
    });

    return res.json(result);
  };

  listNotifications = async (req, res) => {
    const result = await this.communicationService.listNotifications({
      auth: req.auth,
      filters: {
        page: req.query.page,
        limit: req.query.limit,
        type: req.query.type,
        isRead: req.query.isRead,
        search: req.query.search
      }
    });

    return res.json(result);
  };

  markNotificationRead = async (req, res) => {
    const result = await this.communicationService.markNotificationRead({
      auth: req.auth,
      notificationId: req.params.notificationId
    });

    return res.json(result);
  };

  markAllNotificationsRead = async (req, res) => {
    const result = await this.communicationService.markAllNotificationsRead({
      auth: req.auth,
      type: req.body.type
    });

    return res.json(result);
  };

  listInquiries = async (req, res) => {
    const result = await this.communicationService.listInquiries({
      auth: req.auth,
      filters: {
        scope: req.query.scope,
        page: req.query.page,
        limit: req.query.limit,
        status: req.query.status,
        priority: req.query.priority,
        search: req.query.search
      }
    });

    return res.json(result);
  };

  createInquiry = async (req, res) => {
    const result = await this.communicationService.createInquiry({
      auth: req.auth,
      payload: req.body
    });

    return res.status(201).json(result);
  };

  replyInquiry = async (req, res) => {
    const result = await this.communicationService.replyInquiry({
      auth: req.auth,
      inquiryId: req.params.inquiryId,
      payload: req.body
    });

    return res.json(result);
  };

  updateInquiryStatus = async (req, res) => {
    const result = await this.communicationService.updateInquiryStatus({
      auth: req.auth,
      inquiryId: req.params.inquiryId,
      status: req.body.status
    });

    return res.json(result);
  };

  markInquiryRead = async (req, res) => {
    const result = await this.communicationService.markInquiryRead({
      auth: req.auth,
      inquiryId: req.params.inquiryId
    });

    return res.json(result);
  };
}
