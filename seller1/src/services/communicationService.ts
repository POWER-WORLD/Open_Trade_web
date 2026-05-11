import { apiRequest } from './apiClient';

const buildQueryString = (searchParams = {}) => {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    const normalized = String(value).trim();
    if (!normalized) return;

    params.set(key, normalized);
  });

  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
};

export const getConversations = async ({ token, userId }) => {
  return apiRequest(`/api/messages/conversations/${encodeURIComponent(userId)}`, {
    method: 'GET',
    token
  });
};

export const getConversationMessages = async ({ token, conversationId, page = 1, limit = 50 }) => {
  const queryString = buildQueryString({ page, limit });

  return apiRequest(`/api/messages/${encodeURIComponent(conversationId)}${queryString}`, {
    method: 'GET',
    token
  });
};

export const sendConversationMessage = async ({ token, payload }) => {
  return apiRequest('/api/messages/send', {
    method: 'POST',
    token,
    body: payload
  });
};

export const markConversationRead = async ({ token, conversationId }) => {
  return apiRequest(`/api/messages/read/${encodeURIComponent(conversationId)}`, {
    method: 'PATCH',
    token
  });
};

export const deleteConversation = async ({ token, conversationId }) => {
  return apiRequest(`/api/messages/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
    token
  });
};

export const getNotifications = async ({ token, searchParams = {} }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/notifications${queryString}`, {
    method: 'GET',
    token
  });
};

export const markSingleNotificationRead = async ({ token, notificationId }) => {
  return apiRequest(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
    token
  });
};

export const markAllNotificationsRead = async ({ token, type }) => {
  return apiRequest('/api/notifications/read-all', {
    method: 'PATCH',
    token,
    body: {
      ...(type ? { type } : {})
    }
  });
};

export const getInquiries = async ({ token, searchParams = {} }) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/inquiries${queryString}`, {
    method: 'GET',
    token
  });
};

export const createInquiry = async ({ token, payload }) => {
  return apiRequest('/api/inquiries', {
    method: 'POST',
    token,
    body: payload
  });
};

export const replyToInquiry = async ({ token, inquiryId, payload }) => {
  return apiRequest(`/api/inquiries/${encodeURIComponent(inquiryId)}/reply`, {
    method: 'POST',
    token,
    body: payload
  });
};

export const updateInquiryStatus = async ({ token, inquiryId, status }) => {
  return apiRequest(`/api/inquiries/${encodeURIComponent(inquiryId)}/status`, {
    method: 'PATCH',
    token,
    body: { status }
  });
};

export const markInquiryAsRead = async ({ token, inquiryId }) => {
  return apiRequest(`/api/inquiries/${encodeURIComponent(inquiryId)}/read`, {
    method: 'PATCH',
    token
  });
};
