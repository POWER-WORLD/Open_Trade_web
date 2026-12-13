import type {
  BuyerNotificationCategory,
  BuyerNotificationItem,
  BuyerNotificationMetadata,
  CompletionOtpDetails,
} from '@/types/notification';

export interface NotificationThemeConfig {
  badge: string;
  badgeClass: string;
  icon: string;
  iconBg: string;
  actionLabel: string;
  actionIcon: string;
}

export function normalizeNotificationRecord(raw: unknown): BuyerNotificationItem {
  const item = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawMeta =
    item.notification_metadata && typeof item.notification_metadata === 'object'
      ? item.notification_metadata
      : item.metadata && typeof item.metadata === 'object'
      ? item.metadata
      : {};

  const createdAt = String(
    item.notification_created_at || item.createdAt || item.created_at || new Date().toISOString(),
  );

  return {
    notification_id: String(item.notification_id || item.id || item._id || ''),
    notification_recipient_id: String(item.notification_recipient_id || item.recipientId || ''),
    actor_id: String(item.actor_id || item.actorId || ''),
    notification_type: String(item.notification_type || item.type || 'system').trim().toLowerCase(),
    notification_title: String(item.notification_title || item.title || ''),
    notification_content: String(item.notification_content || item.body || item.content || ''),
    entity_type: item.entity_type ? String(item.entity_type).toLowerCase() : item.entityType ? String(item.entityType).toLowerCase() : null,
    entity_id: item.entity_id ? String(item.entity_id) : item.entityId ? String(item.entityId) : null,
    notification_is_read: Boolean(item.notification_is_read ?? item.isRead ?? false),
    notification_metadata: rawMeta as BuyerNotificationMetadata,
    notification_created_at: createdAt,
    notification_updated_at: String(item.notification_updated_at || item.updatedAt || createdAt),
  };
}

export function extractCompletionOtpDetails(
  item: BuyerNotificationItem,
  nowMs: number = Date.now(),
): CompletionOtpDetails {
  const type = item.notification_type.toLowerCase();
  const meta = item.notification_metadata || {};
  const metaType = String(meta.type || '').toLowerCase();

  const isDeliveryOtp = type === 'delivery_otp' || metaType === 'delivery_otp';
  const isServiceOtp = type === 'service_otp' || metaType === 'service_otp';
  const otpCode = String(meta.otp_code || meta.otp || '').trim();

  if ((!isDeliveryOtp && !isServiceOtp) || !otpCode) {
    return {
      isOtp: false,
      otpKind: null,
      otpCode: '',
      isExpired: false,
      isSuperseded: false,
      isCompleted: false,
      isActive: false,
    };
  }

  const expiresAt = meta.expires_at ? String(meta.expires_at) : undefined;
  const expiresMs = expiresAt ? new Date(expiresAt).getTime() : NaN;
  const isExpired = Number.isFinite(expiresMs) && expiresMs <= nowMs;
  const isSuperseded = Boolean(meta.superseded);
  const isCompleted = Boolean(meta.completed || meta.otp_used);

  return {
    isOtp: true,
    otpKind: isDeliveryOtp ? 'delivery_otp' : 'service_otp',
    otpCode,
    orderId: meta.order_id ? String(meta.order_id) : item.entity_type === 'order' && item.entity_id ? item.entity_id : undefined,
    orderNumber: meta.order_number ? String(meta.order_number) : undefined,
    bookingId: meta.booking_id ? String(meta.booking_id) : item.entity_type === 'booking' && item.entity_id ? item.entity_id : undefined,
    agentName: meta.agent_name ? String(meta.agent_name) : meta.executor_name ? String(meta.executor_name) : undefined,
    agentPhone: meta.agent_phone ? String(meta.agent_phone) : meta.executor_phone ? String(meta.executor_phone) : undefined,
    serviceName: meta.service_name ? String(meta.service_name) : undefined,
    expiresAt,
    isExpired,
    isSuperseded,
    isCompleted,
    isActive: !isExpired && !isSuperseded && !isCompleted,
  };
}

export function getNotificationCategory(item: BuyerNotificationItem): BuyerNotificationCategory {
  const type = item.notification_type.toLowerCase();
  const entityType = (item.entity_type || '').toLowerCase();

  if (type === 'delivery_otp' || type === 'service_otp') {
    return 'otp';
  }
  if (type.includes('order') || entityType === 'order') {
    return 'order';
  }
  if (type.includes('booking') || type.includes('service') || entityType === 'booking') {
    return 'booking';
  }
  if (type.includes('message') || entityType === 'conversation') {
    return 'message';
  }
  if (type.includes('inquiry') || entityType === 'inquiry') {
    return 'inquiry';
  }
  return 'system';
}

export function getNotificationTheme(item: BuyerNotificationItem): NotificationThemeConfig {
  const type = item.notification_type.toLowerCase();
  const entityType = (item.entity_type || '').toLowerCase();

  if (type === 'delivery_otp') {
    return {
      badge: 'Delivery OTP',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      icon: 'fa-solid fa-shield-check',
      iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-slate-950',
      actionLabel: 'Track Order',
      actionIcon: 'fa-solid fa-arrow-right',
    };
  }
  if (type === 'service_otp') {
    return {
      badge: 'Service OTP',
      badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      icon: 'fa-solid fa-shield-check',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
      actionLabel: 'View Booking',
      actionIcon: 'fa-solid fa-arrow-right',
    };
  }
  if (type.includes('order') || entityType === 'order') {
    return {
      badge: 'Order Update',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      icon: 'fa-solid fa-box-open',
      iconBg: 'bg-emerald-500 text-white',
      actionLabel: 'View Order',
      actionIcon: 'fa-solid fa-arrow-right',
    };
  }
  if (type.includes('booking') || type.includes('service') || entityType === 'booking') {
    return {
      badge: 'Service Update',
      badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
      icon: 'fa-solid fa-calendar-check',
      iconBg: 'bg-teal-600 text-white',
      actionLabel: 'View Booking',
      actionIcon: 'fa-solid fa-arrow-right',
    };
  }
  if (type.includes('message') || entityType === 'conversation') {
    return {
      badge: 'New Message',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      icon: 'fa-solid fa-comment-dots',
      iconBg: 'bg-blue-600 text-white',
      actionLabel: 'Open Chat',
      actionIcon: 'fa-solid fa-comments',
    };
  }
  if (type.includes('inquiry') || entityType === 'inquiry') {
    return {
      badge: 'Query Update',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
      icon: 'fa-solid fa-circle-question',
      iconBg: 'bg-amber-500 text-slate-950',
      actionLabel: 'View Query',
      actionIcon: 'fa-solid fa-circle-info',
    };
  }
  return {
    badge: 'System Alert',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: 'fa-solid fa-bell',
    iconBg: 'bg-slate-700 text-white',
    actionLabel: 'View All',
    actionIcon: 'fa-solid fa-eye',
  };
}

export function getNotificationTargetHref(item: BuyerNotificationItem): string {
  const type = item.notification_type.toLowerCase();
  const entityType = (item.entity_type || '').toLowerCase();
  const meta = item.notification_metadata || {};

  if (type === 'delivery_otp' || type.includes('order') || entityType === 'order') {
    const orderRef = meta.order_id || meta.order_number || item.entity_id;
    return orderRef ? `/orders?order_id=${encodeURIComponent(String(orderRef))}` : '/orders';
  }

  if (type === 'service_otp' || type.includes('booking') || type.includes('service') || entityType === 'booking') {
    const bookingRef = meta.booking_id || item.entity_id;
    return bookingRef ? `/bookings?booking_id=${encodeURIComponent(String(bookingRef))}` : '/bookings';
  }

  if (type.includes('message') || entityType === 'conversation') {
    const queryParams = new URLSearchParams();
    if (meta.conversation_id) queryParams.set('conversation_id', String(meta.conversation_id));
    if (meta.sender_id) queryParams.set('receiver_id', String(meta.sender_id));
    const qs = queryParams.toString();
    return qs ? `/messages?${qs}` : '/messages';
  }

  if (type.includes('inquiry') || entityType === 'inquiry') {
    const inquiryId = meta.inquiry_id ? String(meta.inquiry_id) : item.entity_id;
    return inquiryId ? `/inquiries?inquiry_id=${encodeURIComponent(inquiryId)}` : '/inquiries';
  }

  if (typeof meta.url === 'string' && meta.url.trim()) {
    return meta.url.trim();
  }

  return '/notifications';
}

export function formatNotificationRelativeTime(isoDate: string): string {
  const timestamp = new Date(isoDate).getTime();
  if (!Number.isFinite(timestamp)) return '';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;

  return new Date(timestamp).toLocaleString([], {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatOtpExpiryLabel(expiresAt?: string): string | null {
  if (!expiresAt) return null;
  const expiryMs = new Date(expiresAt).getTime();
  if (!Number.isFinite(expiryMs)) return null;

  const remainingMs = expiryMs - Date.now();
  if (remainingMs <= 0) return 'Expired';

  const remainingMins = Math.ceil(remainingMs / 60000);
  if (remainingMins < 60) {
    return `Expires in ${remainingMins} min${remainingMins === 1 ? '' : 's'}`;
  }

  return `Valid until ${new Date(expiryMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}
