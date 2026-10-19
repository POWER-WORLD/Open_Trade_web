import { emitMessageCreatedEvent, emitMessageReadEvent } from './communication.socket.js';

export class CommunicationController {
  constructor({ communicationService }) {
    this.communicationService = communicationService;
  }

  listConversations = async (req, res) => {
    const result = await this.communicationService.listConversations({
      auth: req.auth,
      requested_user_id: req.params.user_id
    });

    return res.json(result);
  };

  getConversationMessages = async (req, res) => {
    const result = await this.communicationService.getConversationMessages({
      auth: req.auth,
      conversation_id: req.params.conversation_id,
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
      message_item: result.message_item
    });

    return res.status(201).json(result);
  };

  markConversationRead = async (req, res) => {
    const result = await this.communicationService.markConversationRead({
      auth: req.auth,
      conversation_id: req.params.conversation_id
    });

    emitMessageReadEvent({
      conversation_id: req.params.conversation_id,
      reader_id: req.auth?.seller_id || req.auth?.user_id || '',
      updated_count: result.updated_count
    });

    return res.json(result);
  };

  deleteConversation = async (req, res) => {
    const result = await this.communicationService.deleteConversation({
      auth: req.auth,
      conversation_id: req.params.conversation_id
    });

    return res.json(result);
  };

  listNotifications = async (req, res) => {
    const result = await this.communicationService.listNotifications({
      auth: req.auth,
      filters: {
        page: req.query.page,
        limit: req.query.limit,
        notification_type: req.query.notification_type,
        notification_is_read: req.query.notification_is_read,
        search: req.query.search
      }
    });

    return res.json(result);
  };

  markNotificationRead = async (req, res) => {
    const result = await this.communicationService.markNotificationRead({
      auth: req.auth,
      notification_id: req.params.notification_id
    });

    return res.json(result);
  };

  markAllNotificationsRead = async (req, res) => {
    const result = await this.communicationService.markAllNotificationsRead({
      auth: req.auth,
      notification_type: req.body.notification_type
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
      inquiry_id: req.params.inquiry_id,
      payload: req.body
    });

    return res.json(result);
  };

  updateInquiryStatus = async (req, res) => {
    const result = await this.communicationService.updateInquiryStatus({
      auth: req.auth,
      inquiry_id: req.params.inquiry_id,
      status: req.body.status
    });

    return res.json(result);
  };

  markInquiryRead = async (req, res) => {
    const result = await this.communicationService.markInquiryRead({
      auth: req.auth,
      inquiry_id: req.params.inquiry_id
    });

    return res.json(result);
  };
}
