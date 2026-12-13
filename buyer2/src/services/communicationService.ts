import { apiClient, toQueryString, type ApiRequestOptions } from '@/services/apiClient';
import type { ApiResponse } from '@/services/api';
import {
  createSocketSubscriptionScope,
  offSocketEvent,
  onSocketEvent,
  type SocketSubscriptionScope,
} from '@/services/socketClient';

export type { ApiResponse } from '@/services/api';
export type { SocketSubscriptionScope };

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

export const NOTIFICATIONS_UPDATED_EVENT_NAME = 'buyer:notifications-updated';

function notifyNotificationsUpdated(): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT_NAME));
}

export const communicationService = {
  getConversations<T = ConversationListPayload>(
    buyer_id: string,
    filters: Record<string, unknown> = {},
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    const query = toQueryString(filters);
    return apiClient<ApiResponse<T>>(`/messages/conversations/${encodeURIComponent(buyer_id)}${query}`, requestOptions);
  },

  getMessages<T = MessagesPayload>(
    message_conversation_id: string,
    options: Record<string, unknown> = {},
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    const query = toQueryString(options);
    return apiClient<ApiResponse<T>>(`/messages/${encodeURIComponent(message_conversation_id)}${query}`, requestOptions);
  },

  sendMessage<T = unknown>(
    payload: Record<string, unknown>,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>('/messages/send', {
      method: 'POST',
      body: payload,
      ...requestOptions,
    });
  },

  markConversationRead<T = unknown>(
    message_conversation_id: string,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/messages/read/${encodeURIComponent(message_conversation_id)}`, {
      method: 'PATCH',
      ...requestOptions,
    });
  },

  updateConversationPreferences<T = unknown>(
    message_conversation_id: string,
    payload: Record<string, unknown>,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/messages/conversations/${encodeURIComponent(message_conversation_id)}/preferences`, {
      method: 'PATCH',
      body: payload,
      ...requestOptions,
    });
  },

  deleteConversation<T = unknown>(
    message_conversation_id: string,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/messages/${encodeURIComponent(message_conversation_id)}`, {
      method: 'DELETE',
      ...requestOptions,
    });
  },

  getNotifications<T = NotificationsPayload>(
    params: Record<string, unknown> = {},
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    const query = toQueryString(params);
    return apiClient<ApiResponse<T>>(`/notifications${query}`, requestOptions);
  },

  async markNotificationRead<T = unknown>(
    notification_id: string,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    const res = await apiClient<ApiResponse<T>>(`/notifications/${encodeURIComponent(notification_id)}/read`, {
      method: 'PATCH',
      ...requestOptions,
    });
    notifyNotificationsUpdated();
    return res;
  },

  async markAllNotificationsRead<T = unknown>(requestOptions?: Partial<ApiRequestOptions>): Promise<ApiResponse<T>> {
    const res = await apiClient<ApiResponse<T>>('/notifications/read-all', {
      method: 'PATCH',
      ...requestOptions,
    });
    notifyNotificationsUpdated();
    return res;
  },

  getInquiries<T = InquiriesPayload>(
    params: Record<string, unknown> = {},
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    const query = toQueryString(params);
    return apiClient<ApiResponse<T>>(`/inquiries${query}`, requestOptions);
  },

  createInquiry<T = unknown>(
    payload: Record<string, unknown>,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>('/inquiries', {
      method: 'POST',
      body: payload,
      ...requestOptions,
    });
  },

  replyToInquiry<T = unknown>(
    inquiry_id: string,
    payload: Record<string, unknown>,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/inquiries/${encodeURIComponent(inquiry_id)}/reply`, {
      method: 'POST',
      body: payload,
      ...requestOptions,
    });
  },

  updateInquiryStatus<T = unknown>(
    inquiry_id: string,
    payload: Record<string, unknown>,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/inquiries/${encodeURIComponent(inquiry_id)}/status`, {
      method: 'PATCH',
      body: payload,
      ...requestOptions,
    });
  },

  markInquiryRead<T = unknown>(
    inquiry_id: string,
    requestOptions?: Partial<ApiRequestOptions>,
  ): Promise<ApiResponse<T>> {
    return apiClient<ApiResponse<T>>(`/inquiries/${encodeURIComponent(inquiry_id)}/read`, {
      method: 'PATCH',
      ...requestOptions,
    });
  },

  /**
   * Real-time event subscription utilities with automatic unsubscription tracking.
   */
  createSubscriptionScope(): SocketSubscriptionScope {
    return createSocketSubscriptionScope();
  },

  on<T = unknown>(eventName: string, handler: (data: T) => void): () => void {
    return onSocketEvent<T>(eventName, handler);
  },

  off<T = unknown>(eventName: string, handler?: (data: T) => void): void {
    offSocketEvent<T>(eventName, handler);
  },

  onNewMessage(handler: (data: unknown) => void): () => void {
    return onSocketEvent('messages:new', handler);
  },

  onReadReceipt(handler: (data: unknown) => void): () => void {
    return onSocketEvent('messages:read', handler);
  },

  onTyping(handler: (data: unknown) => void): () => void {
    return onSocketEvent('messages:typing', handler);
  },

  onPresence(handler: (data: unknown) => void): () => void {
    return onSocketEvent('messages:presence', handler);
  },

  onNotification(handler: (data: unknown) => void): () => void {
    return onSocketEvent('notifications:new', handler);
  },

  onOrderStatusUpdated(handler: (data: unknown) => void): () => void {
    return onSocketEvent('order:status_updated', handler);
  },

  onBookingStatusUpdated(handler: (data: unknown) => void): () => void {
    return onSocketEvent('booking:status_updated', handler);
  },
};
