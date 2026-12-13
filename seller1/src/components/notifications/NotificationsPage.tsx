'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  HelpCircle,
  Loader2,
  MessageSquare,
  ShoppingBag
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import {
  getNotifications,
  markAllNotificationsRead,
  markSingleNotificationRead
} from '@/services/communicationService';

type NotificationFilter = 'all' | 'order' | 'message' | 'inquiry' | 'system';

const formatDateTime = (value: string | number | Date | null | undefined) => {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const NOTIFICATION_FILTERS: Array<{ id: NotificationFilter; label: string; icon: React.ReactNode }> = [
  { id: 'all', label: 'All Alerts', icon: <Bell size={13} /> },
  { id: 'order', label: 'Orders', icon: <ShoppingBag size={13} /> },
  { id: 'message', label: 'Chat Messages', icon: <MessageSquare size={13} /> },
  { id: 'inquiry', label: 'Customer Queries', icon: <HelpCircle size={13} /> },
  { id: 'system', label: 'System', icon: <Bell size={13} /> },
];

export const NotificationsPage: React.FC = () => {
  const router = useRouter();
  const { token, loading: authLoading } = useAuth() as any;

  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('all');
  const [isReadFilter, setIsReadFilter] = useState<'all' | 'read' | 'unread'>('all');

  const normalizedReadFilter = useMemo(() => {
    if (isReadFilter === 'read') return true;
    if (isReadFilter === 'unread') return false;
    return undefined;
  }, [isReadFilter]);

  const loadNotifications = useCallback(async () => {
    if (!token) {
      if (!authLoading) setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await getNotifications({
        token,
        searchParams: {
          page: 1,
          limit: 100,
          isRead: normalizedReadFilter,
          type: activeFilter === 'all' ? undefined : activeFilter
        }
      });

      setNotifications(Array.isArray(response?.notifications) ? response.notifications : []);
      setUnreadCount(Number(response?.summary?.unreadCount) || 0);
    } catch (error: any) {
      const message = error?.message || 'Failed to load notifications';
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [activeFilter, authLoading, normalizedReadFilter, token]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkSingleRead = async (notificationId: string) => {
    try {
      await markSingleNotificationRead({ token, notification_id: notificationId });
      setNotifications((previous) =>
        previous.map((notification) =>
          (notification.notification_id || notification.id) === notificationId
            ? { ...notification, is_read: true, isRead: true }
            : notification
        )
      );
      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error: any) {
      toast.error(error.message || 'Failed to mark notification as read');
    }
  };

  const handleMarkAllRead = async () => {
    if (!token) return;

    setIsMarkingAll(true);
    try {
      await markAllNotificationsRead({ token, notification_type: activeFilter === 'all' ? undefined : activeFilter });
      setNotifications((previous) => previous.map((notification) => ({ ...notification, is_read: true, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (error: any) {
      toast.error(error.message || 'Failed to mark all notifications as read');
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleActionClick = (notification: any) => {
    const isRead = Boolean(notification.is_read ?? notification.isRead);
    const nId = notification.notification_id || notification.id;
    if (!isRead) {
      handleMarkSingleRead(nId);
    }

    const type = String(notification.notification_type || notification.type || '').toLowerCase();
    const entityType = String(notification.entity_type || notification.entityType || '').toLowerCase();

    if (type.includes('order') || entityType === 'order') {
      router.push('/seller/orders');
      return;
    }

    if (type.includes('message') || entityType === 'conversation') {
      router.push('/seller/messages');
      return;
    }

    if (type.includes('inquiry') || entityType === 'inquiry') {
      const inqId = notification.notification_metadata?.inquiry_id || notification.metadata?.inquiryId || notification.entity_id || notification.entityId;
      router.push(`/seller/inquiries${inqId ? `?id=${inqId}` : ''}`);
      return;
    }

    if (notification.notification_metadata?.url || notification.metadata?.url) {
      router.push(notification.notification_metadata?.url || notification.metadata.url);
    }
  };

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'all') return notifications;
    return notifications.filter((n) => {
      const t = String(n.notification_type || n.type || '').toLowerCase();
      const e = String(n.entity_type || n.entityType || '').toLowerCase();
      if (activeFilter === 'order') return t.includes('order') || e === 'order';
      if (activeFilter === 'message') return t.includes('message') || e === 'conversation';
      if (activeFilter === 'inquiry') return t.includes('inquiry') || e === 'inquiry';
      return !t.includes('order') && !t.includes('message') && !t.includes('inquiry');
    });
  }, [notifications, activeFilter]);

  const getTheme = (type: string, entityType = '') => {
    const t = String(type || '').toLowerCase();
    const e = String(entityType || '').toLowerCase();

    if (t.includes('order') || e === 'order') {
      return {
        badge: 'Order Event',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        icon: <ShoppingBag size={15} className="text-emerald-600" />,
        actionLabel: 'View Order'
      };
    }
    if (t.includes('message') || e === 'conversation') {
      return {
        badge: 'Live Chat',
        badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
        icon: <MessageSquare size={15} className="text-blue-600" />,
        actionLabel: 'Open Chat'
      };
    }
    if (t.includes('inquiry') || e === 'inquiry') {
      return {
        badge: 'Customer Query',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
        icon: <HelpCircle size={15} className="text-purple-600" />,
        actionLabel: 'Review Inquiry'
      };
    }
    return {
      badge: 'System Alert',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: <Bell size={15} className="text-slate-600" />,
      actionLabel: 'Details'
    };
  };

  return (
    <div className="space-y-4 pb-8 max-w-7xl mx-auto">
      <PageHeader
        title="Notifications & Alerts"
        subtitle={`Real-time updates, customer inquiry alerts, and order events. Unread: ${unreadCount}`}
        variant="gradient"
        onRefresh={loadNotifications}
        isRefreshing={isLoading}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter notifications by read status"
              value={isReadFilter}
              onChange={(event) => setIsReadFilter(event.target.value as 'all' | 'read' | 'unread')}
              className="h-9 rounded-xl border border-input bg-card px-3 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">All statuses</option>
              <option value="unread">Unread only</option>
              <option value="read">Read only</option>
            </select>

            <Button
              type="button"
              size="sm"
              className="rounded-xl"
              onClick={handleMarkAllRead}
              disabled={isMarkingAll || unreadCount === 0}
            >
              {isMarkingAll ? (
                <Loader2 size={14} className="mr-1.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCheck size={14} className="mr-1.5" aria-hidden="true" />
              )}
              Mark all read
            </Button>
          </div>
        }
      />

      {/* Tri-Pillar Communication Hub Navigation Switcher */}
      <nav
        aria-label="Communication sections"
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-xs"
      >
        <Link
          href="/seller/messages"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-foreground/80 transition hover:bg-muted"
        >
          <MessageSquare size={14} className="text-primary" aria-hidden="true" />
          <span>Live Messages</span>
        </Link>

        <Link
          href="/seller/notifications"
          aria-current="page"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs transition"
        >
          <Bell size={14} aria-hidden="true" />
          <span>Notifications</span>
          {unreadCount > 0 && (
            <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-extrabold text-primary">
              {unreadCount}
            </span>
          )}
        </Link>

        <Link
          href="/seller/inquiries"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-foreground/80 transition hover:bg-muted"
        >
          <HelpCircle size={14} className="text-violet-600" aria-hidden="true" />
          <span>Customer Inquiries</span>
        </Link>
      </nav>

      <div className="space-y-4 overflow-hidden rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5">
        {/* Type Filters */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3">
          {NOTIFICATION_FILTERS.map((filterItem) => {
            const isActive = activeFilter === filterItem.id;
            return (
              <button
                key={filterItem.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveFilter(filterItem.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                  isActive
                    ? 'bg-foreground text-background shadow-xs'
                    : 'border border-border bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {filterItem.icon}
                <span>{filterItem.label}</span>
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
            <LoadingSpinner size="sm" label="Loading notifications" />
            <span>Loading notifications...</span>
          </div>
        ) : error ? (
          <ErrorState
            title="Unable to load notifications"
            message={error}
            onRetry={loadNotifications}
          />
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications found"
            description="There are no updates matching your current filter."
          />
        ) : (
          <div className="space-y-2.5">
            {filteredNotifications.map((notification) => {
              const theme = getTheme(notification.type, notification.entityType);

              return (
                <div
                  key={notification.notification_id || notification.id}
                  className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 ${
                    (notification.is_read ?? notification.isRead)
                      ? 'border-slate-200 bg-white hover:border-slate-300'
                      : 'border-blue-200 bg-gradient-to-r from-blue-50/50 via-white to-amber-50/30 shadow-xs'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 mt-0.5">
                      {theme.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${theme.badgeClass}`}>
                          {theme.badge}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 leading-snug">{notification.notification_title || notification.title}</h3>
                        {!(notification.is_read ?? notification.isRead) && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600 text-white font-extrabold">New</span>
                        )}
                      </div>

                      {(notification.notification_content || notification.body) && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed break-words">{notification.notification_content || notification.body}</p>
                      )}

                      <div className="mt-2 text-[11px] text-slate-400 flex flex-wrap gap-3">
                        <span>{formatDateTime(notification.created_at || notification.createdAt)}</span>
                        {(notification.actor_id || notification.actorId) && <span>From: {notification.actor_id || notification.actorId}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleActionClick(notification)}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 text-white px-3 py-1.5 text-xs font-bold hover:bg-blue-600 transition shadow-xs"
                    >
                      <span>{theme.actionLabel}</span>
                      <ArrowRight size={12} />
                    </button>

                    {!(notification.is_read ?? notification.isRead) && (
                      <button
                        type="button"
                        onClick={() => handleMarkSingleRead(notification.notification_id || notification.id)}
                        className="rounded-xl border border-slate-200 text-slate-600 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-100 transition"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
