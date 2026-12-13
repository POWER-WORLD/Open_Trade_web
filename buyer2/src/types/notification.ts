export type BuyerNotificationCategory =
  | 'otp'
  | 'order'
  | 'booking'
  | 'message'
  | 'inquiry'
  | 'system';

export interface BuyerNotificationMetadata {
  type?: string;
  otp_code?: string;
  otp?: string;
  order_id?: string;
  order_number?: string;
  booking_id?: string;
  agent_id?: string;
  executor_id?: string;
  agent_name?: string;
  executor_name?: string;
  agent_phone?: string;
  executor_phone?: string;
  service_name?: string;
  expires_at?: string;
  superseded?: boolean;
  completed?: boolean;
  otp_used?: boolean;
  conversation_id?: string;
  sender_id?: string;
  inquiry_id?: string;
  url?: string;
  [key: string]: unknown;
}

export interface BuyerNotificationItem {
  notification_id: string;
  notification_recipient_id: string;
  actor_id: string;
  notification_type: string;
  notification_title: string;
  notification_content: string;
  entity_type: string | null;
  entity_id: string | null;
  notification_is_read: boolean;
  notification_metadata: BuyerNotificationMetadata;
  notification_created_at: string;
  notification_updated_at: string;
}

export interface CompletionOtpDetails {
  isOtp: boolean;
  otpKind: 'delivery_otp' | 'service_otp' | null;
  otpCode: string;
  orderId?: string;
  orderNumber?: string;
  bookingId?: string;
  agentName?: string;
  agentPhone?: string;
  serviceName?: string;
  expiresAt?: string;
  isExpired: boolean;
  isSuperseded: boolean;
  isCompleted: boolean;
  isActive: boolean;
}
