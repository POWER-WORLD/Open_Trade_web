"use client";

import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { CompletionOtpHighlight } from "@/components/notifications/CompletionOtpHighlight";
import { Pagination } from "@/components/shared/Pagination";
import { AppIcon } from "@/components/ui/AppIcon";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { NotificationRowSkeleton } from "@/components/ui/SkeletonLoader";
import { getToken } from "@/services/auth";
import { communicationService } from "@/services/communicationService";
import { connectSocket } from "@/services/socketClient";
import type { BuyerNotificationCategory, BuyerNotificationItem } from "@/types/notification";
import {
  extractCompletionOtpDetails,
  getNotificationCategory,
  getNotificationTargetHref,
  getNotificationTheme,
  normalizeNotificationRecord,
} from "@/utils/notificationHelper";

type NotificationFilterKind = "all" | BuyerNotificationCategory;

const NOTIFICATION_FILTERS: Array<{ id: NotificationFilterKind; label: string; icon: string }> = [
  { id: "all", label: "All Alerts", icon: "fa-solid fa-list-ul" },
  { id: "otp", label: "Completion OTPs", icon: "fa-solid fa-shield-check" },
  { id: "order", label: "Orders", icon: "fa-solid fa-bag-shopping" },
  { id: "booking", label: "Service Bookings", icon: "fa-solid fa-calendar-check" },
  { id: "message", label: "Live Chat", icon: "fa-solid fa-comments" },
  { id: "inquiry", label: "Queries", icon: "fa-solid fa-circle-question" },
  { id: "system", label: "System", icon: "fa-solid fa-bell" },
];

interface NotificationItemRowProps {
  item: BuyerNotificationItem;
  onActionClick: (item: BuyerNotificationItem) => void;
  onMarkRead: (id: string) => void;
}

const NotificationItemRow = React.memo(function NotificationItemRow({
  item,
  onActionClick,
  onMarkRead,
}: NotificationItemRowProps) {
  const theme = useMemo(() => getNotificationTheme(item), [item]);
  const otpDetails = useMemo(() => extractCompletionOtpDetails(item), [item]);

  const formattedDate = useMemo(() => {
    return new Date(item.notification_created_at).toLocaleString([], {
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [item.notification_created_at]);

  const handleAction = useCallback(() => {
    onActionClick(item);
  }, [item, onActionClick]);

  const handleMarkOne = useCallback(() => {
    onMarkRead(item.notification_id);
  }, [item.notification_id, onMarkRead]);

  return (
    <article
      className={`group relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 ${
        otpDetails.isOtp && otpDetails.isActive
          ? "border-amber-300 bg-gradient-to-r from-amber-50/70 via-white to-orange-50/40 shadow-sm"
          : item.notification_is_read
          ? "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
          : "border-blue-200 bg-gradient-to-r from-blue-50/50 via-white to-amber-50/30 shadow-xs"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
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
              {!item.notification_is_read ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                  Unread
                </span>
              ) : null}
            </div>

            <h3 className="mt-1.5 text-sm font-bold text-slate-900 leading-snug">
              {item.notification_title}
            </h3>

            {item.notification_content ? (
              <p className="mt-1 text-xs text-slate-600 leading-relaxed break-words">
                {item.notification_content}
              </p>
            ) : null}

            {otpDetails.isOtp && otpDetails.otpKind && (
              <div className="mt-3">
                <CompletionOtpHighlight
                  otpCode={otpDetails.otpCode}
                  otpKind={otpDetails.otpKind}
                  orderNumber={otpDetails.orderNumber}
                  orderId={otpDetails.orderId}
                  bookingId={otpDetails.bookingId}
                  serviceName={otpDetails.serviceName}
                  agentName={otpDetails.agentName}
                  agentPhone={otpDetails.agentPhone}
                  expiresAt={otpDetails.expiresAt}
                  isCompleted={otpDetails.isCompleted}
                  isSuperseded={otpDetails.isSuperseded}
                  isExpired={otpDetails.isExpired}
                />
              </div>
            )}

            <p className="mt-2.5 text-[11px] font-medium text-slate-400">{formattedDate}</p>
          </div>
        </div>

        {/* Smart Action Button & Mark Read */}
        <div className="flex shrink-0 sm:flex-col items-center sm:items-end justify-between gap-2">
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-primary transition cursor-pointer"
          >
            <span>{theme.actionLabel}</span>
            <AppIcon name={`${theme.actionIcon} text-[10px]`} />
          </button>

          {!item.notification_is_read ? (
            <button
              type="button"
              onClick={handleMarkOne}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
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
  const [items, setItems] = useState<BuyerNotificationItem[]>([]);
  const [filterKind, setFilterKind] = useState<NotificationFilterKind>("all");
  const [readFilter, setReadFilter] = useState<"all" | "read" | "unread">("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let isMounted = true;
    setIsLoading(true);
    setError("");

    async function fetchNotifications() {
      try {
        const response = await communicationService.getNotifications(
          {
            page: 1,
            limit: 100,
            isRead: readFilter === "all" ? undefined : readFilter === "read",
            search: debouncedSearch || undefined,
            type: filterKind === "all" ? undefined : filterKind,
          },
          { signal: controller.signal },
        );

        if (!controller.signal.aborted && isMounted) {
          const payload = response?.data;
          const rows = Array.isArray(payload?.items) ? payload.items : [];
          setItems(rows.map(normalizeNotificationRecord));
          setUnreadCount(Number(payload?.unreadCount ?? payload?.unread_count ?? 0));
        }
      } catch (requestError: unknown) {
        if (!controller.signal.aborted && isMounted) {
          setError(
            requestError instanceof Error ? requestError.message : "Unable to load notifications.",
          );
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
  }, [filterKind, readFilter, debouncedSearch, refreshTrigger]);

  // Real-time Socket.IO subscription for live OTP & status notifications
  useEffect(() => {
    const token = getToken();
    if (token) {
      connectSocket(token);
    }

    const unsubNotif = communicationService.onNotification((rawPayload: unknown) => {
      const payloadObj =
        rawPayload && typeof rawPayload === "object" ? (rawPayload as Record<string, unknown>) : {};
      const nextItem = normalizeNotificationRecord(payloadObj.notification ?? rawPayload);
      if (!nextItem.notification_id) {
        setRefreshTrigger((prev) => prev + 1);
        return;
      }

      setItems((prev) => {
        const withoutDup = prev.filter((i) => i.notification_id !== nextItem.notification_id);
        return [nextItem, ...withoutDup];
      });
      if (!nextItem.notification_is_read) {
        setUnreadCount((prev) => prev + 1);
      }
    });

    const unsubOrder = communicationService.onOrderStatusUpdated(() => {
      setRefreshTrigger((prev) => prev + 1);
    });

    const unsubBooking = communicationService.onBookingStatusUpdated(() => {
      setRefreshTrigger((prev) => prev + 1);
    });

    return () => {
      unsubNotif();
      unsubOrder();
      unsubBooking();
    };
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  const markOneRead = useCallback(async (id: string) => {
    try {
      await communicationService.markNotificationRead(id);
      setItems((previous) =>
        previous.map((item) =>
          item.notification_id === id
            ? {
                ...item,
                notification_is_read: true,
              }
            : item,
        ),
      );
      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to mark notification as read.",
      );
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await communicationService.markAllNotificationsRead();
      setItems((previous) =>
        previous.map((item) => ({ ...item, notification_is_read: true })),
      );
      setUnreadCount(0);
      setSuccess("All notifications marked as read.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to mark all notifications as read.",
      );
    }
  }, []);

  const handleActionClick = useCallback(
    (item: BuyerNotificationItem) => {
      if (!item.notification_is_read) {
        void markOneRead(item.notification_id);
      }
      router.push(getNotificationTargetHref(item));
    },
    [markOneRead, router],
  );

  const PAGE_SIZE = 20;
  const [currentPage, setCurrentPage] = useState(1);

  const filteredItems = useMemo(() => {
    if (filterKind === "all") return items;
    return items.filter((item) => getNotificationCategory(item) === filterKind);
  }, [items, filterKind]);

  const activeOtpBannerItems = useMemo(
    () =>
      items
        .map((item) => ({ item, otp: extractCompletionOtpDetails(item) }))
        .filter((entry) => entry.otp.isOtp && entry.otp.isActive),
    [items],
  );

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
        subtitle="View Delivery & Service Completion OTPs, live order updates, messages, and customer queries."
      >
        <ResponseAlert message={error} variant="error" />
        <ResponseAlert message={success} variant="success" />

        {activeOtpBannerItems.length > 0 && (
          <section className="mb-5 rounded-3xl border border-amber-300 bg-gradient-to-r from-amber-50 via-white to-emerald-50/50 p-4 sm:p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-xs">
                  <AppIcon name="shield-check" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Active Completion Verification OTP{activeOtpBannerItems.length > 1 ? "s" : ""}
                  </h2>
                  <p className="text-[11px] text-slate-600">
                    Provide this code to your delivery partner or service executive only when your order or service is complete.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                {activeOtpBannerItems.length} Active
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {activeOtpBannerItems.map(({ item, otp }) => (
                <CompletionOtpHighlight
                  key={`active-otp-${item.notification_id}`}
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
                />
              ))}
            </div>
          </section>
        )}

        <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Notification Feed</h2>
              <p className="text-xs text-slate-500">
                {unreadCount > 0
                  ? `You have ${unreadCount} unread update(s)`
                  : "All updates are caught up"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <AppIcon
                  name="magnifying-glass"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                />
                <input
                  aria-label="Search notifications"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search alerts or OTPs..."
                  className="w-48 sm:w-60 rounded-xl border border-slate-300 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary"
                />
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                title="Refresh notifications"
              >
                <AppIcon name="rotate-right" />
              </button>

              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={unreadCount === 0}
                className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 hover:bg-slate-800 transition cursor-pointer"
              >
                <AppIcon name="check-double" className="mr-1.5" />
                Mark all read
              </button>
            </div>
          </header>

          {/* Filter Pills & Read Filters */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {NOTIFICATION_FILTERS.map((filterOption) => {
                const isActive = filterKind === filterOption.id;
                return (
                  <button
                    key={filterOption.id}
                    type="button"
                    onClick={() => {
                      setFilterKind(filterOption.id);
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                      isActive
                        ? "bg-slate-900 text-white shadow-xs"
                        : "border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <AppIcon name={filterOption.icon} />
                    <span>{filterOption.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(["all", "unread", "read"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setReadFilter(mode);
                    setCurrentPage(1);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                    readFilter === mode
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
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
              <p className="text-xs text-slate-500 mt-1">
                There are no updates matching your current filter.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {paginatedItems.map((item) => (
                  <NotificationItemRow
                    key={item.notification_id}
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
