"use client";

import { useCallback, useEffect, useState } from 'react';

import { AccountPageShell } from '@/components/account/AccountPageShell';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { ResponseAlert } from '@/components/ui/ResponseAlert';
import { communicationService } from '@/services/communicationService';

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  actorId: string;
};

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'read' | 'unread'>('all');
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
        isRead: filter === 'all' ? undefined : filter === 'read',
        search: search || undefined,
      });

      const payload = response?.data;
      const rows = Array.isArray(payload?.items) ? payload.items : [];

      setItems(
        rows.map((row: unknown) => {
          const item = row as Record<string, unknown>;

          return {
            id: String(item.id || ''),
            type: String(item.type || ''),
            title: String(item.title || ''),
            body: String(item.body || ''),
            isRead: Boolean(item.isRead),
            createdAt: String(item.createdAt || new Date().toISOString()),
            actorId: String(item.actorId || ''),
          };
        }),
      );
      setUnreadCount(Number(payload?.unreadCount || 0));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to load notifications.');
    } finally {
      setIsLoading(false);
    }
  }, [filter, search]);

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
      setSuccess('Notification marked as read.');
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

  return (
    <RequireAuth>
      <AccountPageShell
        title="Notifications"
        subtitle="Advanced notification center with read filters, instant read actions, and server-side search."
      >
        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Inbox Notifications</h2>
              <p className="text-sm text-slate-500">Unread count: {unreadCount}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search notifications"
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => void loadNotifications()}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white"
              >
                Mark all read
              </button>
            </div>
          </header>

          <div className="mb-4 flex items-center gap-2">
            {(['all', 'unread', 'read'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFilter(mode)}
                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                  filter === mode ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <article key={i} className="rounded-2xl border border-slate-200 p-3.5 bg-white animate-pulse space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2 flex-1 max-w-lg">
                      <div className="h-4 w-1/3 rounded bg-slate-200" />
                      <div className="h-3 w-1/6 rounded bg-slate-200" />
                      <div className="h-4 w-3/4 rounded bg-slate-200" />
                      <div className="h-3 w-1/4 rounded bg-slate-200" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
              No notifications found for this filter.
            </div>
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-3.5 ${
                    item.isRead ? 'border-slate-200 bg-white' : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 text-xs uppercase tracking-wide text-slate-500">{item.type}</p>
                      <p className="mt-1.5 text-sm text-slate-700">{item.body}</p>
                      <p className="mt-2 text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleString()} • Actor: {item.actorId || 'system'}
                      </p>
                    </div>

                    {!item.isRead ? (
                      <button
                        type="button"
                        onClick={() => void markOneRead(item.id)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </AccountPageShell>
    </RequireAuth>
  );
}
