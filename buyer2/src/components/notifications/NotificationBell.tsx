"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CompletionOtpHighlight } from "@/components/notifications/CompletionOtpHighlight";
import { AppIcon } from "@/components/ui/AppIcon";
import { getToken } from "@/services/auth";
import {
  communicationService,
  NOTIFICATIONS_UPDATED_EVENT_NAME,
} from "@/services/communicationService";
import { connectSocket } from "@/services/socketClient";
import type { BuyerNotificationItem } from "@/types/notification";
import {
  extractCompletionOtpDetails,
  formatNotificationRelativeTime,
  getNotificationTargetHref,
  getNotificationTheme,
  normalizeNotificationRecord,
} from "@/utils/notificationHelper";

export interface NotificationBellProps {
  loggedIn: boolean;
  variant?: "desktop" | "mobile";
}

export const NotificationBell = React.memo(function NotificationBell({
  loggedIn,
  variant = "desktop",
}: NotificationBellProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<BuyerNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const fetchRecentNotifications = useCallback(async () => {
    if (!loggedIn) {
      setItems([]);
      setUnreadCount(0);
      return;
    }

    setIsLoading(true);
    try {
      const response = await communicationService.getNotifications({ page: 1, limit: 15 });
      const payload = response?.data;
      const rawRows = Array.isArray(payload?.items) ? payload.items : [];
      setItems(rawRows.map(normalizeNotificationRecord));
      setUnreadCount(Number(payload?.unreadCount ?? payload?.unread_count ?? 0));
    } catch {
      // Keep current state when offline/transient error
    } finally {
      setIsLoading(false);
    }
  }, [loggedIn]);

  useEffect(() => {
    if (!loggedIn) {
      setItems([]);
      setUnreadCount(0);
      setOpen(false);
      return;
    }

    void fetchRecentNotifications();

    const token = getToken();
    if (token) {
      connectSocket(token);
    }

    const unsubNotif = communicationService.onNotification((rawPayload: unknown) => {
      const payloadObj =
        rawPayload && typeof rawPayload === "object" ? (rawPayload as Record<string, unknown>) : {};
      const nextItem = normalizeNotificationRecord(payloadObj.notification ?? rawPayload);
      if (!nextItem.notification_id) {
        void fetchRecentNotifications();
        return;
      }

      setItems((prev) => {
        const filtered = prev.filter((item) => item.notification_id !== nextItem.notification_id);
        return [nextItem, ...filtered].slice(0, 15);
      });
      if (!nextItem.notification_is_read) {
        setUnreadCount((prev) => prev + 1);
      }
    });

    const unsubOrderStatus = communicationService.onOrderStatusUpdated(() => {
      void fetchRecentNotifications();
    });

    const unsubBookingStatus = communicationService.onBookingStatusUpdated(() => {
      void fetchRecentNotifications();
    });

    const handleNotificationsUpdated = () => {
      void fetchRecentNotifications();
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT_NAME, handleNotificationsUpdated);

    return () => {
      unsubNotif();
      unsubOrderStatus();
      unsubBookingStatus();
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT_NAME, handleNotificationsUpdated);
    };
  }, [loggedIn, fetchRecentNotifications]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleToggle = useCallback(() => {
    if (!loggedIn) {
      router.push("/login?redirectAfterLogin=%2Fnotifications");
      return;
    }
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        void fetchRecentNotifications();
      }
      return next;
    });
  }, [loggedIn, router, fetchRecentNotifications]);

  const handleMarkOneRead = useCallback(async (notificationId: string) => {
    try {
      await communicationService.markNotificationRead(notificationId);
      setItems((prev) =>
        prev.map((item) =>
          item.notification_id === notificationId ? { ...item, notification_is_read: true } : item,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await communicationService.markAllNotificationsRead();
      setItems((prev) => prev.map((item) => ({ ...item, notification_is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    } finally {
      setMarkingAll(false);
    }
  }, [unreadCount, markingAll]);

  const handleItemClick = useCallback(
    (item: BuyerNotificationItem) => {
      if (!item.notification_is_read) {
        void handleMarkOneRead(item.notification_id);
      }
      setOpen(false);
      router.push(getNotificationTargetHref(item));
    },
    [handleMarkOneRead, router],
  );

  const activeOtpNotifications = useMemo(
    () =>
      items
        .map((item) => ({ item, otp: extractCompletionOtpDetails(item) }))
        .filter((entry) => entry.otp.isOtp && entry.otp.isActive),
    [items],
  );

  const buttonClass =
    variant === "mobile"
      ? "relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-amber-50 hover:text-amber-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer"
      : "relative flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-slate-700 transition-all hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer";

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        className={buttonClass}
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
        }
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <AppIcon name="bell" className="text-lg" />
        {loggedIn && unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -right-0.5 -top-0.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-gradient-to-r from-amber-500 to-orange-600 px-1 text-[10px] font-black text-white shadow-xs ring-2 ring-white"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Notifications dropdown"
          className="absolute right-0 top-full z-50 mt-2 w-[340px] sm:w-[400px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/90 px-4 py-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
              <p className="text-[11px] text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread alert(s)` : "You're all caught up"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  disabled={markingAll}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition disabled:opacity-50 cursor-pointer"
                >
                  <AppIcon name="check-double" className="text-[10px]" aria-hidden="true" />
                  <span>Mark all read</span>
                </button>
              )}
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="text-xs font-bold text-amber-700 hover:underline"
              >
                View all
              </Link>
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
            {activeOtpNotifications.length > 0 && (
              <div className="space-y-2.5 bg-amber-50/40 p-3">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                  <AppIcon name="shield-check" className="text-amber-600" aria-hidden="true" />
                  Active Completion OTP{activeOtpNotifications.length > 1 ? "s" : ""}
                </p>
                {activeOtpNotifications.slice(0, 2).map(({ item, otp }) => (
                  <div
                    key={`pinned-${item.notification_id}`}
                    onClick={() => handleItemClick(item)}
                    className="cursor-pointer"
                  >
                    <CompletionOtpHighlight
                      otpCode={otp.otpCode}
                      otpKind={otp.otpKind!}
                      orderNumber={otp.orderNumber}
                      orderId={otp.orderId}
                      bookingId={otp.bookingId}
                      serviceName={otp.serviceName}
                      agentName={otp.agentName}
                      agentPhone={otp.agentPhone}
                      expiresAt={otp.expiresAt}
                      isCompleted={otp.isCompleted}
                      isSuperseded={otp.isSuperseded}
                      isExpired={otp.isExpired}
                      compact
                    />
                  </div>
                ))}
              </div>
            )}

            {isLoading && items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Loading notifications...
              </div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center">
                <AppIcon name="bell-slash" className="mx-auto mb-2 text-2xl text-slate-300" />
                <p className="text-xs font-semibold text-slate-700">No notifications yet</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Order updates and completion OTPs will appear here.
                </p>
              </div>
            ) : (
              items.slice(0, 8).map((item) => {
                const theme = getNotificationTheme(item);
                const otp = extractCompletionOtpDetails(item);
                return (
                  <button
                    key={item.notification_id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleItemClick(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 cursor-pointer ${
                      item.notification_is_read ? "bg-white" : "bg-blue-50/40"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs shadow-2xs ${theme.iconBg}`}
                    >
                      <AppIcon name={theme.icon} aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${theme.badgeClass}`}
                        >
                          {theme.badge}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400">
                          {formatNotificationRelativeTime(item.notification_created_at)}
                        </span>
                      </div>

                      <p className="mt-1 text-xs font-bold text-slate-900 line-clamp-1">
                        {item.notification_title}
                      </p>

                      {otp.isOtp ? (
                        <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-1">
                          OTP:{" "}
                          <strong className="font-mono text-slate-900">{otp.otpCode}</strong>
                          {otp.agentName ? ` · ${otp.agentName}` : ""}
                        </p>
                      ) : item.notification_content ? (
                        <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
                          {item.notification_content}
                        </p>
                      ) : null}
                    </div>

                    {!item.notification_is_read && (
                      <span
                        className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600"
                        aria-label="Unread"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs">
            <Link
              href="/messages"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-slate-900"
            >
              <AppIcon name="comments" className="text-xs" aria-hidden="true" />
              <span>Messages</span>
            </Link>
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-amber-700"
            >
              <span>All Notifications</span>
              <AppIcon name="arrow-right" className="text-[10px]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
});
