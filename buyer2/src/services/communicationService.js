import { apiClient, toQueryString } from '@/services/apiClient';

export const communicationService = {
  getConversations(userId, filters = {}) {
    const query = toQueryString(filters);
    return apiClient(`/messages/conversations/${encodeURIComponent(userId)}${query}`);
  },

  getMessages(conversationId, options = {}) {
    const query = toQueryString(options);
    return apiClient(`/messages/${encodeURIComponent(conversationId)}${query}`);
  },

  sendMessage(payload) {
    return apiClient('/messages/send', {
      method: 'POST',
      body: payload,
    });
  },

  markConversationRead(conversationId) {
    return apiClient(`/messages/read/${encodeURIComponent(conversationId)}`, {
      method: 'PATCH',
    });
  },

  updateConversationPreferences(conversationId, payload) {
    return apiClient(`/messages/conversations/${encodeURIComponent(conversationId)}/preferences`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deleteConversation(conversationId) {
    return apiClient(`/messages/${encodeURIComponent(conversationId)}`, {
      method: 'DELETE',
    });
  },

  getNotifications(params = {}) {
    const query = toQueryString(params);
    return apiClient(`/notifications${query}`);
  },

  markNotificationRead(notificationId) {
    return apiClient(`/notifications/${encodeURIComponent(notificationId)}/read`, {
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

  replyToInquiry(inquiryId, payload) {
    return apiClient(`/inquiries/${encodeURIComponent(inquiryId)}/reply`, {
      method: 'POST',
      body: payload,
    });
  },

  updateInquiryStatus(inquiryId, payload) {
    return apiClient(`/inquiries/${encodeURIComponent(inquiryId)}/status`, {
      method: 'PATCH',
      body: payload,
    });
  },

  markInquiryRead(inquiryId) {
    return apiClient(`/inquiries/${encodeURIComponent(inquiryId)}/read`, {
      method: 'PATCH',
    });
  },
};
