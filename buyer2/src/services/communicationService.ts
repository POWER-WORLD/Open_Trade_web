import { apiClient, toQueryString } from '@/services/apiClient';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data: T;
  error?: unknown;
}

export interface ConversationListPayload {
  items?: unknown[];
  total_items?: number;
  [key: string]: unknown;
}

export interface MessagesPayload {
  messages?: unknown[];
  conversation?: unknown;
  hasMore?: boolean;
  items?: unknown[];
  [key: string]: unknown;
}

export interface NotificationsPayload {
  items?: unknown[];
  unreadCount?: number;
  unread_count?: number;
  total_items?: number;
  [key: string]: unknown;
}

export interface InquiriesPayload {
  items?: unknown[];
  total_items?: number;
  [key: string]: unknown;
}

export const communicationService = {
  getConversations<T = ConversationListPayload>(buyer_id: string, filters: Record<string, unknown> = {}): Promise<ApiResponse<T>> {
    const query = toQueryString(filters);
    return apiClient<ApiResponse<T>>(`/messages/conversations/${encodeURIComponent(buyer_id)}${query}`);
  },

  getMessages<T = MessagesPayload>(message_conversation_id: string, options: Record<string, unknown> = {}): Promise<ApiResponse<T>> {
    const query = toQueryString(options);
    return apiClient<ApiResponse<T>>(`/messages/${encodeURIComponent(message_conversation_id)}${query}`);
  },

  sendMessage<T = unknown>(payload: Record<string, unknown>): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>('/messages/send', {
      method: 'POST',
      body: payload,
    });
  },

  markConversationRead<T = unknown>(message_conversation_id: string): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/messages/read/${encodeURIComponent(message_conversation_id)}`, {
      method: 'PATCH',
    });
  },

  updateConversationPreferences<T = unknown>(message_conversation_id: string, payload: Record<string, unknown>): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/messages/conversations/${encodeURIComponent(message_conversation_id)}/preferences`, {
      method: 'PATCH',
      body: payload,
    });
  },

  deleteConversation<T = unknown>(message_conversation_id: string): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/messages/${encodeURIComponent(message_conversation_id)}`, {
      method: 'DELETE',
    });
  },

  getNotifications<T = NotificationsPayload>(params: Record<string, unknown> = {}): Promise<ApiResponse<T>> {
    const query = toQueryString(params);
    return apiClient<ApiResponse<T>>(`/notifications${query}`);
  },

  markNotificationRead<T = unknown>(notification_id: string): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/notifications/${encodeURIComponent(notification_id)}/read`, {
      method: 'PATCH',
    });
  },

  markAllNotificationsRead<T = unknown>(): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>('/notifications/read-all', {
      method: 'PATCH',
    });
  },

  getInquiries<T = InquiriesPayload>(params: Record<string, unknown> = {}): Promise<ApiResponse<T>> {
    const query = toQueryString(params);
    return apiClient<ApiResponse<T>>(`/inquiries${query}`);
  },

  createInquiry<T = unknown>(payload: Record<string, unknown>): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>('/inquiries', {
      method: 'POST',
      body: payload,
    });
  },

  replyToInquiry<T = unknown>(inquiry_id: string, payload: Record<string, unknown>): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/inquiries/${encodeURIComponent(inquiry_id)}/reply`, {
      method: 'POST',
      body: payload,
    });
  },

  updateInquiryStatus<T = unknown>(inquiry_id: string, payload: Record<string, unknown>): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/inquiries/${encodeURIComponent(inquiry_id)}/status`, {
      method: 'PATCH',
      body: payload,
    });
  },

  markInquiryRead<T = unknown>(inquiry_id: string): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/inquiries/${encodeURIComponent(inquiry_id)}/read`, {
      method: 'PATCH',
    });
  },
};
