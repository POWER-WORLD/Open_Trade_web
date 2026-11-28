"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { AccountPageShell } from '@/components/account/AccountPageShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ResponseAlert } from '@/components/ui/ResponseAlert';
import { NotificationRowSkeleton } from '@/components/ui/SkeletonLoader';
import { communicationService } from '@/services/communicationService';
import { AppIcon } from "@/components/ui/AppIcon";
import { Pagination } from "@/components/shared/Pagination";

type NotificationCategory = 'all' | 'order' | 'message' | 'inquiry' | 'system';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  actorId: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

interface CategoryTheme {
  badge: string;
  badgeClass: string;
  icon: string;
  iconBg: string;
  actionLabel: string;
  actionIcon: string;
}

const CATEGORIES: Array<{ id: NotificationCategory; label: string; icon: string }> = [
  { id: 'all', label: 'All Alerts', icon: 'fa-solid fa-list-ul' },
  { id: 'order', label: 'Orders', icon: 'fa-solid fa-bag-shopping' },
  { id: 'message', label: 'Live Chat', icon: 'fa-solid fa-comments' },
  { id: 'inquiry', label: 'Queries', icon: 'fa-solid fa-circle-question' },
  { id: 'system', label: 'System', icon: 'fa-solid fa-bell' },
];

function getCategoryTheme(type: string, entityType = ''): CategoryTheme {
  const normalizedType = type.toLowerCase();
  const normalizedEntity = entityType.toLowerCase();

  if (normalizedType.includes('order') || normalizedEntity === 'order') {
    return {
      badge: 'Order Update',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      icon: 'fa-solid fa-box-open',
      iconBg: 'bg-emerald-500 text-white',
      actionLabel: 'View Order',
      actionIcon: 'fa-solid fa-arrow-right',
    };
  }
  if (normalizedType.includes('message') || normalizedEntity === 'conversation') {
    return {
      badge: 'New Message',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      icon: 'fa-solid fa-comment-dots',
      iconBg: 'bg-blue-600 text-white',
      actionLabel: 'Open Chat',
      actionIcon: 'fa-solid fa-comments',
    };
  }
  if (normalizedType.includes('inquiry') || normalizedEntity === 'inquiry') {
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
    actionLabel: 'Details',
    actionIcon: 'fa-solid fa-eye',
  };
}

interface NotificationItemRowProps {
  item: NotificationItem;
  onActionClick: (item: NotificationItem) => void;
  onMarkRead: (id: string) => void;
}

const NotificationItemRow = React.memo(function NotificationItemRow({
  item,
  onActionClick,
  onMarkRead,
}: NotificationItemRowProps) {
  const theme = useMemo(() => getCategoryTheme(item.type, item.entityType), [item.type, item.entityType]);

  const formattedDate = useMemo(() => {
    return new Date(item.createdAt).toLocaleString([], {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [item.createdAt]);

  const handleAction = useCallback(() => {
    onActionClick(item);
  }, [item, onActionClick]);

  const handleMarkOne = useCallback(() => {
    onMarkRead(item.id);
  }, [item.id, onMarkRead]);

  return (
    <article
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
            <AppIcon name={`${theme.icon} text-sm`} />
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
              {formattedDate}
            </p>
          </div>
        </div>

        {/* Smart Action Button & Mark Read */}
        <div className="flex shrink-0 flex-col items-end gap-2">
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-primary transition"
          >
            <span>{theme.actionLabel}</span>
            <AppIcon name={`${theme.actionIcon} text-[10px]`} />
          </button>

          {!item.isRead ? (
            <button
              type="button"
              onClick={handleMarkOne}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition"
            >
              Mark as read
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
});

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [category, setCategory] = useState<NotificationCategory>('all');
  const [readFilter, setReadFilter] = useState<'all' | 'read' | 'unread'>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Network Request Cancellation & Race Condition Prevention
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let isMounted = true;
    setIsLoading(true);
    setError('');

    async function fetchNotifications() {
      try {
        const response = await communicationService.getNotifications({
          page: 1,
          limit: 100,
          isRead: readFilter === 'all' ? undefined : readFilter === 'read',
          search: debouncedSearch || undefined,
          type: category === 'all' ? undefined : category,
        });

        if (!controller.signal.aborted && isMounted) {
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
                metadata: (item.metadata as Record<string, unknown>) || {},
              };
            }),
          );
          setUnreadCount(Number(payload?.unreadCount || 0));
        }
      } catch (requestError: unknown) {
        if (!controller.signal.aborted && isMounted) {
          setError(requestError instanceof Error ? requestError.message : 'Unable to load notifications.');
        }
      } finally {
        if (!controller.signal.aborted && isMounted) {
          setIsLoading(false);
        }
      }
    }

    void fetchNotifications();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [category, readFilter, debouncedSearch, refreshTrigger]);

  const handleRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  const markOneRead = useCallback(async (id: string) => {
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
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await communicationService.markAllNotificationsRead();
      setItems((previous) => previous.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      setSuccess('All notifications marked as read.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to mark all notifications as read.');
    }
  }, []);

  const handleActionClick = useCallback(async (item: NotificationItem) => {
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
      if (item.metadata?.conversation_id) queryParams.set('conversation_id', String(item.metadata.conversation_id));
      if (item.metadata?.sender_id) queryParams.set('receiver_id', String(item.metadata.sender_id));
      router.push(`/messages${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
      return;
    }

    if (type.includes('inquiry') || entityType === 'inquiry') {
      const inq_id = item.metadata?.inquiry_id ? String(item.metadata.inquiry_id) : item.entityId;
      router.push(`/inquiries${inq_id ? `?id=${inq_id}` : ''}`);
      return;
    }

    // Default fallback
    if (item.metadata?.url && typeof item.metadata.url === 'string') {
      router.push(item.metadata.url);
    }
  }, [markOneRead, router]);

  const PAGE_SIZE = 20;
  const [currentPage, setCurrentPage] = useState(1);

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

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(
    () => filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredItems, safePage],
  );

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
            <AppIcon name="comments" className="text-blue-600 text-sm" />
            <span>Live Chat</span>
          </Link>

          <Link
            href="/notifications"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition"
          >
            <AppIcon name="bell" className="text-sm" />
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
            <AppIcon name="circle-question" className="text-amber-500 text-sm" />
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
                <AppIcon name="magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search alerts..."
                  className="w-48 sm:w-60 rounded-xl border border-slate-300 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary"
                />
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                title="Refresh notifications"
              >
                <AppIcon name="rotate-right" />
              </button>

              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={unreadCount === 0}
                className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 hover:bg-slate-800 transition"
              >
                <AppIcon name="check-double" className="mr-1.5" />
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
                    <AppIcon name={cat.icon} />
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
            <NotificationRowSkeleton />
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
              <AppIcon name="bell-slash" className="text-3xl text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No notifications found</p>
              <p className="text-xs text-slate-500 mt-1">There are no updates matching your current filter.</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {paginatedItems.map((item) => (
                  <NotificationItemRow
                    key={item.id}
                    item={item}
                    onActionClick={handleActionClick}
                    onMarkRead={markOneRead}
                  />
                ))}
              </div>
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                className="mt-4"
              />
            </>
          )}
        </div>
      </AccountPageShell>
    </RequireAuth>
  );
}
