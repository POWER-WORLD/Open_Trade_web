import { apiRequest } from './apiClient';

const buildQueryString = (searchParams: Record<string, unknown> = {}) => {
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

export const getConversations = async ({
  token,
  user_id,
  signal
}: {
  token?: string | null;
  user_id: string;
  signal?: AbortSignal;
}) => {
  return apiRequest(`/api/messages/conversations/${encodeURIComponent(user_id)}`, {
    method: 'GET',
    token,
    signal,
    skipCache: true
  });
};

export const getConversationMessages = async ({
  token,
  conversation_id,
  page = 1,
  limit = 50,
  signal
}: {
  token?: string | null;
  conversation_id: string;
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}) => {
  const queryString = buildQueryString({ page, limit });

  return apiRequest(`/api/messages/${encodeURIComponent(conversation_id)}${queryString}`, {
    method: 'GET',
    token,
    signal,
    skipCache: true
  });
};

export const sendConversationMessage = async ({
  token,
  payload
}: {
  token?: string | null;
  payload: Record<string, unknown>;
}) => {
  return apiRequest('/api/messages/send', {
    method: 'POST',
    token,
    body: payload
  });
};

export const markConversationRead = async ({
  token,
  conversation_id
}: {
  token?: string | null;
  conversation_id: string;
}) => {
  return apiRequest(`/api/messages/read/${encodeURIComponent(conversation_id)}`, {
    method: 'PATCH',
    token
  });
};

export const deleteConversation = async ({
  token,
  conversation_id
}: {
  token?: string | null;
  conversation_id: string;
}) => {
  return apiRequest(`/api/messages/${encodeURIComponent(conversation_id)}`, {
    method: 'DELETE',
    token
  });
};

export const getNotifications = async ({
  token,
  searchParams = {}
}: {
  token?: string | null;
  searchParams?: Record<string, unknown>;
}) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/notifications${queryString}`, {
    method: 'GET',
    token
  });
};

export const markSingleNotificationRead = async ({
  token,
  notification_id
}: {
  token?: string | null;
  notification_id: string;
}) => {
  return apiRequest(`/api/notifications/${encodeURIComponent(notification_id)}/read`, {
    method: 'PATCH',
    token
  });
};

export const markAllNotificationsRead = async ({
  token,
  notification_type
}: {
  token?: string | null;
  notification_type?: string;
}) => {
  return apiRequest('/api/notifications/read-all', {
    method: 'PATCH',
    token,
    body: {
      ...(notification_type ? { notification_type } : {})
    }
  });
};

export const getInquiries = async ({
  token,
  searchParams = {},
  signal
}: {
  token?: string | null;
  searchParams?: Record<string, unknown>;
  signal?: AbortSignal;
}) => {
  const queryString = buildQueryString(searchParams);
  return apiRequest(`/api/inquiries${queryString}`, {
    method: 'GET',
    token,
    signal
  });
};

export const createInquiry = async ({
  token,
  payload
}: {
  token?: string | null;
  payload: Record<string, unknown>;
}) => {
  return apiRequest('/api/inquiries', {
    method: 'POST',
    token,
    body: payload
  });
};

export const replyToInquiry = async ({
  token,
  inquiry_id,
  payload
}: {
  token?: string | null;
  inquiry_id: string;
  payload: Record<string, unknown>;
}) => {
  return apiRequest(`/api/inquiries/${encodeURIComponent(inquiry_id)}/reply`, {
    method: 'POST',
    token,
    body: payload
  });
};

export const updateInquiryStatus = async ({
  token,
  inquiry_id,
  status
}: {
  token?: string | null;
  inquiry_id: string;
  status: string;
}) => {
  return apiRequest(`/api/inquiries/${encodeURIComponent(inquiry_id)}/status`, {
    method: 'PATCH',
    token,
    body: { status }
  });
};

export const markInquiryAsRead = async ({
  token,
  inquiry_id
}: {
  token?: string | null;
  inquiry_id: string;
}) => {
  return apiRequest(`/api/inquiries/${encodeURIComponent(inquiry_id)}/read`, {
    method: 'PATCH',
    token
  });
};
