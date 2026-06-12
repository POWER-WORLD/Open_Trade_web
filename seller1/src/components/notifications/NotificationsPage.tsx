'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, Loader2, RefreshCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import {
  getNotifications,
  markAllNotificationsRead,
  markSingleNotificationRead
} from '@/services/communicationService';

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

export const NotificationsPage: React.FC = () => {
  const { token } = useAuth() as any;

  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [isReadFilter, setIsReadFilter] = useState<'all' | 'read' | 'unread'>('all');

  const normalizedReadFilter = useMemo(() => {
    if (isReadFilter === 'read') return true;
    if (isReadFilter === 'unread') return false;
    return undefined;
  }, [isReadFilter]);

  const loadNotifications = useCallback(async () => {
    if (!token) return;

    setIsLoading(true);
    try {
      const response = await getNotifications({
        token,
        searchParams: {
          page: 1,
          limit: 50,
          isRead: normalizedReadFilter
        }
      });

      setNotifications(Array.isArray(response?.notifications) ? response.notifications : []);
      setUnreadCount(Number(response?.summary?.unreadCount) || 0);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }, [normalizedReadFilter, token]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkSingleRead = async (notificationId: string) => {
    try {
      await markSingleNotificationRead({ token, notificationId });
      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === notificationId
            ? { ...notification, isRead: true }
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
      await markAllNotificationsRead({ token, type: undefined as any });
      setNotifications((previous) => previous.map((notification) => ({ ...notification, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch (error: any) {
      toast.error(error.message || 'Failed to mark all notifications as read');
    } finally {
      setIsMarkingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        subtitle={`Stay up to date with updates and system notifications. Unread: ${unreadCount}`}
        variant="gradient"
        badgeText="Updates & Alerts"
        badgeIcon={<Bell className="h-3.5 w-3.5 text-blue-600" />}
        breadcrumbs={[
          { label: 'Home', href: '/seller' },
          { label: 'Notifications' }
        ]}
        actions={
          <div className="flex items-center gap-2 bg-white/40 p-1.5 rounded-xl border border-slate-200 backdrop-blur">
            <select
              value={isReadFilter}
              onChange={(event) => setIsReadFilter(event.target.value as 'all' | 'read' | 'unread')}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm bg-white text-gray-700 outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>

            <button
              type="button"
              onClick={loadNotifications}
              className="p-2 rounded-lg border border-gray-200 text-gray-600 bg-white hover:bg-gray-50"
              title="Refresh"
            >
              <RefreshCcw size={16} />
            </button>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={isMarkingAll || unreadCount === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 text-white px-3 py-2 text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isMarkingAll ? <Loader2 size={16} className="animate-spin" /> : <CheckCheck size={16} />}
              Mark all read
            </button>
          </div>
        }
      />

      <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
            <Loader2 size={16} className="animate-spin" />
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No notifications found for this filter.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 ${
                  notification.isRead ? 'bg-white' : 'bg-blue-50/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Bell size={16} className={notification.isRead ? 'text-gray-400' : 'text-blue-600'} />
                    <h2 className="text-sm font-semibold text-gray-900">{notification.title}</h2>
                    {!notification.isRead && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-600 text-white">New</span>
                    )}
                  </div>
                  {notification.body && (
                    <p className="text-sm text-gray-600 mt-1 break-words">{notification.body}</p>
                  )}
                  <div className="mt-2 text-xs text-gray-400 flex flex-wrap gap-3">
                    <span>Type: {notification.type || 'general'}</span>
                    <span>{formatDateTime(notification.createdAt)}</span>
                  </div>
                </div>

                {!notification.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkSingleRead(notification.id)}
                    className="self-start rounded-lg border border-blue-200 text-blue-700 px-3 py-1.5 text-xs font-semibold hover:bg-blue-50"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
