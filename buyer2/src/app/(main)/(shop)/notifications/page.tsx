"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AccountPageShell } from '@/components/account/AccountPageShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ResponseAlert } from '@/components/ui/ResponseAlert';
import { communicationService } from '@/services/communicationService';

type NotificationCategory = 'all' | 'order' | 'message' | 'inquiry' | 'system';

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  actorId: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, any>;
};

const CATEGORIES: Array<{ id: NotificationCategory; label: string; icon: string }> = [
  { id: 'all', label: 'All Alerts', icon: 'fa-solid fa-list-ul' },
  { id: 'order', label: 'Orders', icon: 'fa-solid fa-bag-shopping' },
  { id: 'message', label: 'Live Chat', icon: 'fa-solid fa-comments' },
  { id: 'inquiry', label: 'Queries', icon: 'fa-solid fa-circle-question' },
  { id: 'system', label: 'System', icon: 'fa-solid fa-bell' },
];

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [category, setCategory] = useState<NotificationCategory>('all');
  const [readFilter, setReadFilter] = useState<'all' | 'read' | 'unread'>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await communicationService.getNotifications({
        page: 1,
        limit: 100,
        isRead: readFilter === 'all' ? undefined : readFilter === 'read',
        search: search.trim() || undefined,
        type: category === 'all' ? undefined : category,
      });

      const payload = response?.data;
      const rows = Array.isArray(payload?.items) ? payload.items : [];

      setItems(
        rows.map((row: unknown) => {
          const item = row as Record<string, unknown>;

          return {
            id: String(item.id || ''),
            type: String(item.type || 'system').toLowerCase(),
            title: String(item.title || ''),
            body: String(item.body || ''),
            isRead: Boolean(item.isRead),
            createdAt: String(item.createdAt || new Date().toISOString()),
            actorId: String(item.actorId || ''),
            entityType: item.entityType ? String(item.entityType) : undefined,
            entityId: item.entityId ? String(item.entityId) : undefined,
            metadata: (item.metadata as Record<string, any>) || {},
          };
        }),
      );
      setUnreadCount(Number(payload?.unreadCount || 0));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load notifications.');
    } finally {
      setIsLoading(false);
    }
  }, [category, readFilter, search]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markOneRead = async (id: string) => {
    try {
      await communicationService.markNotificationRead(id);
      setItems((previous) =>
        previous.map((item) =>
          item.id === id
            ? {
                ...item,
                isRead: true,
              }
            : item,
        ),
      );
      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to mark notification as read.');
    }
  };

  const markAllRead = async () => {
    try {
      await communicationService.markAllNotificationsRead();
      setItems((previous) => previous.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      setSuccess('All notifications marked as read.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to mark all notifications as read.');
    }
  };

  const handleActionClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      void markOneRead(item.id);
    }

    const type = item.type.toLowerCase();
    const entityType = item.entityType?.toLowerCase() || '';

    if (type.includes('order') || entityType === 'order') {
      router.push('/orders');
      return;
    }

    if (type.includes('message') || entityType === 'conversation') {
      const queryParams = new URLSearchParams();
      if (item.metadata?.conversationId) queryParams.set('conversationId', item.metadata.conversationId);
      if (item.metadata?.senderId) queryParams.set('directReceiverId', item.metadata.senderId);
      router.push(`/messages${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
      return;
    }

    if (type.includes('inquiry') || entityType === 'inquiry') {
      const inqId = item.metadata?.inquiryId || item.entityId;
      router.push(`/inquiries${inqId ? `?id=${inqId}` : ''}`);
      return;
    }

    // Default fallback
    if (item.metadata?.url) {
      router.push(item.metadata.url);
    }
  };

  const filteredItems = useMemo(() => {
    if (category === 'all') return items;
    return items.filter((item) => {
      const t = item.type.toLowerCase();
      const e = (item.entityType || '').toLowerCase();
      if (category === 'order') return t.includes('order') || e === 'order';
      if (category === 'message') return t.includes('message') || e === 'conversation';
      if (category === 'inquiry') return t.includes('inquiry') || e === 'inquiry';
      return !t.includes('order') && !t.includes('message') && !t.includes('inquiry');
    });
  }, [items, category]);

  const getCategoryTheme = (type: string, entityType = '') => {
    const t = type.toLowerCase();
    const e = entityType.toLowerCase();

    if (t.includes('order') || e === 'order') {
      return {
        badge: 'Order Update',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        icon: 'fa-solid fa-box-open',
        iconBg: 'bg-emerald-500 text-white',
        actionLabel: 'View Order',
        actionIcon: 'fa-solid fa-arrow-right',
      };
    }
    if (t.includes('message') || e === 'conversation') {
      return {
        badge: 'New Message',
        badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
        icon: 'fa-solid fa-comment-dots',
        iconBg: 'bg-blue-600 text-white',
        actionLabel: 'Open Chat',
        actionIcon: 'fa-solid fa-comments',
      };
    }
    if (t.includes('inquiry') || e === 'inquiry') {
      return {
        badge: 'Query Update',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
        icon: 'fa-solid fa-circle-question',
        iconBg: 'bg-purple-600 text-white',
        actionLabel: 'View Query',
        actionIcon: 'fa-solid fa-circle-info',
      };
    }
    return {
      badge: 'System Alert',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      icon: 'fa-solid fa-bell',
      iconBg: 'bg-slate-700 text-white',
      actionLabel: 'Details',
      actionIcon: 'fa-solid fa-eye',
    };
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="Communication & Alerts"
        subtitle="Manage live messages, actionable notification updates, and customer queries in one place."
      >
        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        {/* Smart Communication Tri-Pillar Switcher */}
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
          <Link
            href="/messages"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <i className="fa-solid fa-comments text-blue-600 text-sm" />
            <span>Live Chat</span>
          </Link>

          <Link
            href="/notifications"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition"
          >
            <i className="fa-solid fa-bell text-sm" />
            <span>Notifications</span>
            {unreadCount > 0 ? (
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-primary">
                {unreadCount}
              </span>
            ) : null}
          </Link>

          <Link
            href="/inquiries"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            <i className="fa-solid fa-circle-question text-purple-600 text-sm" />
            <span>Customer Queries</span>
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Notification Feed</h2>
              <p className="text-xs text-slate-500">
                {unreadCount > 0 ? `You have ${unreadCount} unread update(s)` : 'All updates are caught up'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search alerts..."
                  className="w-48 sm:w-60 rounded-xl border border-slate-300 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary"
                />
              </div>

              <button
                type="button"
                onClick={() => void loadNotifications()}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                title="Refresh notifications"
              >
                <i className="fa-solid fa-rotate-right" />
              </button>

              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={unreadCount === 0}
                className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 hover:bg-slate-800 transition"
              >
                <i className="fa-solid fa-check-double mr-1.5" />
                Mark all read
              </button>
            </div>
          </header>

          {/* Category Pills & Read Filters */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => {
                const isActive = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <i className={cat.icon} />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(['all', 'unread', 'read'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setReadFilter(mode)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition ${
                    readFilter === mode ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <article key={i} className="rounded-2xl border border-slate-200 p-4 bg-white animate-pulse space-y-2">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-200" />
                    <div className="space-y-2 flex-1 max-w-lg">
                      <div className="h-4 w-1/3 rounded bg-slate-200" />
                      <div className="h-3 w-1/4 rounded bg-slate-200" />
                      <div className="h-3 w-3/4 rounded bg-slate-200" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
              <i className="fa-solid fa-bell-slash text-3xl text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No notifications found</p>
              <p className="text-xs text-slate-500 mt-1">There are no updates matching your current filter.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const theme = getCategoryTheme(item.type, item.entityType);

                return (
                  <article
                    key={item.id}
                    className={`group relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 ${
                      item.isRead
                        ? 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                        : 'border-blue-200 bg-gradient-to-r from-blue-50/50 via-white to-amber-50/30 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-xs ${theme.iconBg}`}
                        >
                          <i className={`${theme.icon} text-sm`} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${theme.badgeClass}`}
                            >
                              {theme.badge}
                            </span>
                            {!item.isRead ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                                Unread
                              </span>
                            ) : null}
                          </div>

                          <h3 className="mt-1.5 text-sm font-bold text-slate-900 leading-snug">
                            {item.title}
                          </h3>

                          {item.body ? (
                            <p className="mt-1 text-xs text-slate-600 leading-relaxed break-words">
                              {item.body}
                            </p>
                          ) : null}

                          <p className="mt-2 text-[11px] font-medium text-slate-400">
                            {new Date(item.createdAt).toLocaleString([], {
                              month: 'short',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>

                      {/* Smart Action Button & Mark Read */}
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleActionClick(item)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-primary transition"
                        >
                          <span>{theme.actionLabel}</span>
                          <i className={`${theme.actionIcon} text-[10px]`} />
                        </button>

                        {!item.isRead ? (
                          <button
                            type="button"
                            onClick={() => void markOneRead(item.id)}
                            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition"
                          >
                            Mark as read
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </AccountPageShell>
    </RequireAuth>
  );
}
