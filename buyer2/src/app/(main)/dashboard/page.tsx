"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { AppIcon } from "@/components/ui/AppIcon";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { AccountListSkeleton } from "@/components/ui/SkeletonLoader";
import { buyerApi } from "@/services/api";
import type { BuyerBooking, BuyerOrder } from "@/types/account";
import { formatDate, formatMoney } from "@/utils/formatters";

type DashboardSummary = {
  orders: BuyerOrder[];
  bookings: BuyerBooking[];
  cartCount: number;
  watchlistCount: number;
  addressCount: number;
};

const QUICK_LINKS = [
  { href: "/orders", label: "Orders & Tracking", icon: "box-open", description: "Track deliveries and download invoices" },
  { href: "/bookings", label: "Service Bookings", icon: "calendar-check", description: "Manage scheduled appointments" },
  { href: "/cart", label: "Shopping Cart", icon: "cart-shopping", description: "Review saved items for checkout" },
  { href: "/wishlist", label: "Watchlist", icon: "heart", description: "Saved products, services, and shops" },
  { href: "/messages", label: "Messages", icon: "comments", description: "Chat directly with sellers and providers" },
  { href: "/addresses", label: "Saved Addresses", icon: "location-dot", description: "Manage delivery locations" },
] as const;

export default function BuyerDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary>({
    orders: [],
    bookings: [],
    cartCount: 0,
    watchlistCount: 0,
    addressCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;

    async function loadDashboard() {
      setIsLoading(true);
      setError("");

      try {
        const [ordersRes, bookingsRes, cartRes, watchlistRes, addressesRes] = await Promise.all([
          buyerApi.getOrders({ signal: controller.signal }).catch(() => null),
          buyerApi.getBookings({ signal: controller.signal }).catch(() => null),
          buyerApi.getCart({ signal: controller.signal }).catch(() => null),
          buyerApi.getWatchlist({ signal: controller.signal }).catch(() => null),
          buyerApi.getAddresses({ signal: controller.signal }).catch(() => null),
        ]);

        if (!isMounted || controller.signal.aborted) {
          return;
        }

        const orders = ordersRes?.data?.items ?? [];
        const bookings = bookingsRes?.data?.items ?? bookingsRes?.data?.bookings ?? [];
        const cartCount = cartRes?.data?.total_items ?? cartRes?.data?.items?.length ?? 0;
        const watchlistCount = watchlistRes?.data?.total_items ?? watchlistRes?.data?.items?.length ?? 0;
        const addressCount = addressesRes?.data?.items?.length ?? 0;

        setSummary({
          orders,
          bookings,
          cartCount,
          watchlistCount,
          addressCount,
        });
      } catch (requestError: unknown) {
        if (isMounted && !controller.signal.aborted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load dashboard summary.");
        }
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const recentOrders = summary.orders.slice(0, 4);
  const upcomingBookings = summary.bookings.slice(0, 3);

  return (
    <RequireAuth>
      <AccountPageShell
        title="Buyer Dashboard"
        subtitle="Track your live orders, service bookings, saved cart items, and account shortcuts."
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />

        {isLoading ? (
          <AccountListSkeleton count={4} withHeader />
        ) : (
          <div className="space-y-6">
            {/* Live Account Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <Link
                href="/orders"
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-amber-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Orders</span>
                  <AppIcon name="box-open" className="text-amber-500" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-black text-slate-900">{summary.orders.length}</p>
              </Link>

              <Link
                href="/bookings"
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-amber-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Bookings</span>
                  <AppIcon name="calendar-check" className="text-amber-500" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-black text-slate-900">{summary.bookings.length}</p>
              </Link>

              <Link
                href="/cart"
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-amber-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Cart Items</span>
                  <AppIcon name="cart-shopping" className="text-amber-500" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-black text-slate-900">{summary.cartCount}</p>
              </Link>

              <Link
                href="/wishlist"
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-amber-300 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Watchlist</span>
                  <AppIcon name="heart" className="text-amber-500" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-black text-slate-900">{summary.watchlistCount}</p>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {/* Recent Orders */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
                  <Link href="/orders" className="text-xs font-bold text-amber-700 hover:underline">
                    View All Orders
                  </Link>
                </div>

                {recentOrders.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                    <p className="text-sm font-semibold text-slate-700">No orders placed yet</p>
                    <p className="mt-1 text-xs text-slate-500">Explore shops and products to place your first order.</p>
                    <Link
                      href="/products"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-xs transition hover:brightness-105"
                    >
                      Browse Products
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentOrders.map((order) => {
                      const currency = order.order_items[0]?.order_item_currency || "INR";
                      const orderLabel = order.order_number || `#${order.order_id.slice(0, 8).toUpperCase()}`;
                      return (
                        <div
                          key={order.order_id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-900">{orderLabel}</p>
                            <p className="text-xs text-slate-500">
                              {formatDate(order.order_created_at)} · {order.order_items.length}{" "}
                              {order.order_items.length === 1 ? "item" : "items"}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold capitalize text-slate-700">
                              {String(order.order_status).replace(/_/g, " ")}
                            </span>
                            <span className="text-sm font-bold text-slate-900">
                              {formatMoney(order.order_total_amount, currency)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Upcoming Service Bookings */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">Service Bookings</h2>
                  <Link href="/bookings" className="text-xs font-bold text-amber-700 hover:underline">
                    View All
                  </Link>
                </div>

                {upcomingBookings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                    <p className="text-sm font-semibold text-slate-700">No service bookings yet</p>
                    <p className="mt-1 text-xs text-slate-500">Schedule vetted providers whenever you need assistance.</p>
                    <Link
                      href="/services"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                      Explore Services
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {upcomingBookings.map((booking) => (
                      <div
                        key={booking.booking_id}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-1 text-sm font-bold text-slate-900">
                            {booking.service_name || `Service #${booking.service_id.slice(0, 8)}`}
                          </p>
                          <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-700">
                            {booking.status || "Pending"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(booking.booking_date)} · {booking.time_slot}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 flex items-center justify-between">
                  <span>Saved delivery addresses</span>
                  <Link href="/addresses" className="font-bold text-slate-900 hover:underline">
                    {summary.addressCount}
                  </Link>
                </div>
              </section>
            </div>

            {/* Quick Navigation Grid */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="mb-4 text-base font-bold text-slate-900">Quick Account Shortcuts</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {QUICK_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-slate-50/50 p-3.5 transition hover:border-amber-300 hover:bg-amber-50/40"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <AppIcon name={item.icon} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{item.label}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        )}
      </AccountPageShell>
    </RequireAuth>
  );
}
