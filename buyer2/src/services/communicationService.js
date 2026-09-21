import { apiClient, toQueryString } from '@/services/apiClient';

export const communicationService = {
  getConversations(buyer_id, filters = {}) {
    const query = toQueryString(filters);
    return apiClient(`/messages/conversations/${encodeURIComponent(buyer_id)}${query}`);
  },

  getMessages(message_conversation_id, options = {}) {
    const query = toQueryString(options);
    return apiClient(`/messages/${encodeURIComponent(message_conversation_id)}${query}`);
  },

  sendMessage(payload) {
    return apiClient('/messages/send', {
      method: 'POST',
      body: payload,
    });
  },

  markConversationRead(message_conversation_id) {
    return apiClient(`/messages/read/${encodeURIComponent(message_conversation_id)}`, {
      method: 'PATCH',
    });
  },

  updateConversationPreferences(message_conversation_id, payload) {
    return apiClient(`/messages/conversations/${encodeURIComponent(message_conversation_id)}/preferences`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deleteConversation(message_conversation_id) {
    return apiClient(`/messages/${encodeURIComponent(message_conversation_id)}`, {
      method: 'DELETE',
    });
  },

  getNotifications(params = {}) {
    const query = toQueryString(params);
    return apiClient(`/notifications${query}`);
  },

  markNotificationRead(notification_id) {
    return apiClient(`/notifications/${encodeURIComponent(notification_id)}/read`, {
      method: 'PATCH',
    });
  },

  markAllNotificationsRead() {
    return apiClient('/notifications/read-all', {
      method: 'PATCH',
    });
  },

  getInquiries(params = {}) {
    const query = toQueryString(params);
    return apiClient(`/inquiries${query}`);
  },

  createInquiry(payload) {
    return apiClient('/inquiries', {
      method: 'POST',
      body: payload,
    });
  },

  replyToInquiry(inquiry_id, payload) {
    return apiClient(`/inquiries/${encodeURIComponent(inquiry_id)}/reply`, {
      method: 'POST',
      body: payload,
    });
  },

  updateInquiryStatus(inquiry_id, payload) {
    return apiClient(`/inquiries/${encodeURIComponent(inquiry_id)}/status`, {
      method: 'PATCH',
      body: payload,
    });
  },

  markInquiryRead(inquiry_id) {
    return apiClient(`/inquiries/${encodeURIComponent(inquiry_id)}/read`, {
      method: 'PATCH',
    });
  },
};
