"use client";

import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useState, useCallback, useMemo, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { OrderRowSkeleton } from "@/components/ui/SkeletonLoader";
import { checkReviewEligibility, createReview, type EntityType } from "@/features/reviews/api/reviewApi";
import { getProductById } from "@/lib/productData";
import { buyerApi } from "@/services/api";
import { getToken } from "@/services/auth";
import { connectSocket, onSocketEvent } from "@/services/socketClient";
import type { ProductData } from "@/types/product";
import type { BuyerOrder, BuyerOrderItem, BuyerBooking, BuyerOrderEvent } from "@/types/account";
import { AppIcon } from "@/components/ui/AppIcon";
import { Modal } from "@/components/ui/Modal";
import { CompletionOtpHighlight } from "@/components/notifications/CompletionOtpHighlight";
import { Pagination } from "@/components/shared/Pagination";
import { formatMoney } from "@/utils/formatters";
import { shouldUnoptimizeImage } from "@/utils/imageSource";
import { extractCompletionOtpDetails, normalizeNotificationRecord } from "@/utils/notificationHelper";

// Dynamically import heavy on-demand modals to minimize initial bundle size
const TrackOrderModal = dynamic(
  () => import("@/components/orders/TrackOrderModal").then((mod) => mod.TrackOrderModal),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    ),
  },
);

const OrderInvoiceModal = dynamic(
  () => import("@/components/orders/OrderInvoiceModal").then((mod) => mod.OrderInvoiceModal),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    ),
  },
);

const ReviewForm = dynamic(
  () => import("@/features/reviews/components/ReviewForm").then((mod) => mod.ReviewForm),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-36 w-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    ),
  },
);

// ─── Types ────────────────────────────────────────────────────────────────────
type ReviewTarget = {
  key: string;
  entityType: EntityType;
  entityId: string;
  shop_id: string;
  seller_id?: string;
  order_id?: string;
  label: string;
  subtitle?: string;
  thumbnail?: string;
};

type ReviewEligibility = {
  canReview: boolean;
  existingReviewId: string | null;
  eligibilityReason?: string;
};

type OrdersActiveTab = "orders" | "bookings";
type StatusFilter = "all" | "active" | "in_transit" | "delivered" | "cancelled";

// ─── Helpers ─────────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string; description: string }> = {
  pending:          { label: "Order Placed",      color: "text-amber-700",   bg: "bg-amber-50 border-amber-200",     icon: "fa-solid fa-clock",              description: "Your order has been received and is waiting for seller confirmation." },
  confirmed:        { label: "Confirmed",         color: "text-blue-700",    bg: "bg-blue-50 border-blue-200",       icon: "fa-solid fa-circle-check",       description: "Seller has confirmed your order." },
  processing:       { label: "Processing",        color: "text-amber-800",   bg: "bg-amber-50 border-amber-200",     icon: "fa-solid fa-gears",              description: "Items are being picked and prepared in the warehouse." },
  packed:           { label: "Packed",            color: "text-amber-700",   bg: "bg-amber-50 border-amber-200",     icon: "fa-solid fa-box",                description: "Your package is packed and ready for carrier pickup." },
  pickup_requested: { label: "Pickup Requested",  color: "text-cyan-700",    bg: "bg-cyan-50 border-cyan-200",       icon: "fa-solid fa-dolly",              description: "Courier partner has been assigned for pickup." },
  shipped:          { label: "Shipped",           color: "text-orange-700",  bg: "bg-orange-50 border-orange-200",   icon: "fa-solid fa-truck-fast",         description: "Package has been dispatched and is on the way." },
  out_for_delivery: { label: "Out for Delivery",  color: "text-sky-700",     bg: "bg-sky-50 border-sky-200",         icon: "fa-solid fa-truck-ramp-box",     description: "Delivery agent is on the way to your address." },
  delivered:        { label: "Delivered",         color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", icon: "fa-solid fa-box-open",          description: "Package has been safely delivered to your address." },
  cancelled:        { label: "Cancelled",         color: "text-rose-700",    bg: "bg-rose-50 border-rose-200",       icon: "fa-solid fa-xmark-circle",       description: "This order was cancelled." },
  returned:         { label: "Returned",          color: "text-orange-700",  bg: "bg-orange-50 border-orange-200",   icon: "fa-solid fa-rotate-left",        description: "Package has been returned to the seller." },
  refunded:         { label: "Refunded",          color: "text-slate-700",   bg: "bg-slate-100 border-slate-200",    icon: "fa-solid fa-receipt",            description: "Payment has been refunded to your original payment method." },
};

const MILESTONES = [
  { key: "placed", label: "Ordered", icon: "fa-solid fa-clipboard-check" },
  { key: "processing", label: "Processing", icon: "fa-solid fa-box" },
  { key: "shipped", label: "Shipped", icon: "fa-solid fa-truck-fast" },
  { key: "delivered", label: "Delivered", icon: "fa-solid fa-box-open" },
];

function getMilestoneIndex(status: string): number {
  const s = String(status || "").toLowerCase();
  if (s === "pending") return 0;
  if (["confirmed", "processing", "packed"].includes(s)) return 1;
  if (["pickup_requested", "shipped", "out_for_delivery"].includes(s)) return 2;
  if (s === "delivered") return 3;
  return 0;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  card: "Credit / Debit Card",
  upi: "UPI",
  net_banking: "Net Banking",
  wallet: "Digital Wallet",
  cod: "Cash on Delivery",
};

const buildReviewKey = (entityType: EntityType, entityId: string) => `${entityType}:${entityId}`;

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// ─── Order Status Timeline ────────────────────────────────────────────────────
function OrderTimeline({ status, events }: { status: string; events?: BuyerOrderEvent[] }) {
  const order_status = String(status || "").toLowerCase();

  if (order_status === "cancelled") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3">
        <AppIcon name="ban" className="text-rose-500 text-base" />
        <div>
          <span className="text-xs font-bold text-rose-800">Order Cancelled</span>
          <p className="text-[11px] text-rose-600">This order has been cancelled. If you were charged, a refund has been initiated.</p>
        </div>
      </div>
    );
  }

  if (order_status === "returned" || order_status === "refunded") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-orange-50 border border-orange-200 px-4 py-3">
        <AppIcon name="rotate-left" className="text-orange-500 text-base" />
        <div>
          <span className="text-xs font-bold text-orange-800">
            Order {order_status === "refunded" ? "Refunded" : "Returned"}
          </span>
          <p className="text-[11px] text-orange-600">Return and refund processing complete for this order.</p>
        </div>
      </div>
    );
  }

  const currentIdx = getMilestoneIndex(status);
  const cfg = STATUS_CONFIG[order_status] ?? STATUS_CONFIG.pending;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1 overflow-x-auto py-1">
        {MILESTONES.map((milestone, idx) => {
          const done = idx < currentIdx;
          const active = idx === currentIdx;
          return (
            <div key={milestone.key} className="flex flex-1 items-center">
              <div className={`flex flex-col items-center gap-1.5 transition-all ${active ? "scale-105" : ""}`}>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                    done
                      ? "border-emerald-500 bg-emerald-500 text-white shadow-sm"
                      : active
                      ? "border-primary bg-primary text-white shadow-md shadow-primary/30 ring-4 ring-primary/10"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  {done ? (
                    <AppIcon name="check" className="text-[11px]" />
                  ) : (
                    <AppIcon name={`${milestone.icon} text-[11px]`} />
                  )}
                </div>
                <span
                  className={`whitespace-nowrap text-[11px] font-semibold ${
                    done ? "text-emerald-700" : active ? "text-primary font-bold" : "text-slate-400"
                  }`}
                >
                  {milestone.label}
                </span>
              </div>
              {idx < MILESTONES.length - 1 && (
                <div
                  className={`mx-2 h-1 flex-1 rounded-full transition-all ${
                    idx < currentIdx ? "bg-emerald-400" : "bg-slate-200"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <AppIcon name={`${cfg.icon} text-slate-400 text-xs`} />
          <span>{cfg.description}</span>
        </div>
        {events && events.length > 0 && (
          <span className="text-[11px] text-slate-400 font-medium whitespace-nowrap">
            {events.length} {events.length === 1 ? "status event" : "status events"} logged
          </span>
        )}
      </div>
    </div>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────
interface OrderCardProps {
  order: BuyerOrder;
  onCancel: (id: string) => void;
  onTrackOrder: (order: BuyerOrder) => void;
  onOpenInvoice: (order: BuyerOrder) => void;
  onReviewShop: (order: BuyerOrder) => void;
  onReviewProduct: (order: BuyerOrder, item: BuyerOrderItem) => void;
  resolveShopMeta: (order: BuyerOrder) => { shop_id: string; name: string; logo?: string; seller_id?: string } | null;
  reviewedTargets: Record<string, boolean>;
  reviewBusyKey: string | null;
}

const OrderCard = React.memo(function OrderCard({
  order,
  onCancel,
  onTrackOrder,
  onOpenInvoice,
  onReviewShop,
  onReviewProduct,
  resolveShopMeta,
  reviewedTargets,
  reviewBusyKey,
}: OrderCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const statusCfg = STATUS_CONFIG[order.order_status] ?? STATUS_CONFIG.pending;
  const currency = order.order_items[0]?.order_item_currency ?? "INR";
  const canCancel = ["pending", "confirmed"].includes(order.order_status);
  const canReviewOrder = order.order_status === "delivered" || order.order_shipping_status === "delivered";
  const isTerminalOrder = ["delivered", "cancelled", "returned", "refunded"].includes(
    String(order.order_status || "").toLowerCase(),
  );
  const activeDeliveryOtp = !isTerminalOrder ? order.delivery_otp || null : null;
  const shopMeta = resolveShopMeta(order);
  const shopKey = shopMeta ? buildReviewKey("shop", shopMeta.shop_id) : "";
  const shopReviewed = Boolean(shopKey && reviewedTargets[shopKey]);

  const handleCancel = async () => {
    setCancelError("");
    setCancelling(true);
    try {
      await buyerApi.cancelOrder(order.order_id);
      setConfirmCancel(false);
      onCancel(order.order_id);
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : "Failed to cancel order. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
            {order.order_number ? (
              <span className="inline-flex items-center gap-1.5 font-mono text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                <AppIcon name="receipt" className="text-[11px]" />
                {order.order_number}
              </span>
            ) : (
              `Order #${order.order_id.slice(0, 8).toUpperCase()}`
            )}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusCfg.bg} ${statusCfg.color}`}
          >
            <AppIcon name={`${statusCfg.icon} text-[10px]`} />
            {statusCfg.label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{formatDateTime(order.order_created_at)}</span>
        </div>
      </div>

      <div className="p-5">
        {/* Status Timeline */}
        <div className="mb-4">
          <OrderTimeline status={order.order_status} events={order.order_events} />
        </div>

        {/* Active Delivery Completion OTP */}
        {activeDeliveryOtp && (
          <div className="mb-4">
            <CompletionOtpHighlight
              otpCode={activeDeliveryOtp}
              otpKind="delivery_otp"
              orderNumber={order.order_number}
              orderId={order.order_id}
              agentName={order.delivery_agent_name || undefined}
              expiresAt={order.delivery_otp_expires_at || undefined}
              compact
            />
          </div>
        )}

        {/* Items preview */}
        <div className="flex flex-wrap items-center gap-3">
          {order.order_items.slice(0, 2).map((item) => (
            <div key={item.order_item_id} className="flex items-center gap-2">
              {item.order_item_thumbnail ? (
                <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 flex-shrink-0">
                  <Image src={item.order_item_thumbnail} alt={item.order_item_name ?? "Item"} fill className="object-cover" sizes="40px" unoptimized={shouldUnoptimizeImage(item.order_item_thumbnail)} />
                </div>
              ) : (
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                  <AppIcon name="box" className="text-slate-400 text-sm" />
                </div>
              )}
              <div className="max-w-[140px]">
                <p className="line-clamp-1 text-xs font-semibold text-slate-800">{item.order_item_name ?? item.product_id}</p>
                <p className="text-[10px] text-slate-500">Qty: {item.order_item_quantity}</p>
              </div>
            </div>
          ))}
          {order.order_items.length > 2 && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              +{order.order_items.length - 2} more
            </span>
          )}
        </div>

        {/* Footer row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            <p className="text-base font-bold text-slate-900">
              {formatMoney(order.order_total_amount, currency)}
            </p>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                order.order_payment_status === "paid"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {order.order_payment_status === "paid" ? "Paid" : "Payment Pending"}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onTrackOrder(order)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white shadow-xs"
            >
              <AppIcon name="location-crosshairs" className="text-[10px]" />
              Track Order
            </button>
            <button
              type="button"
              onClick={() => onOpenInvoice(order)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              title="View & Print Official Tax Invoice"
            >
              <AppIcon name="file-invoice" className="text-[10px] text-slate-500" />
              Invoice
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400"
            >
              <AppIcon name={`fa-solid ${expanded ? "fa-chevron-up" : "fa-chevron-down"} text-[10px]`} />
              {expanded ? "Hide Details" : "View Details"}
            </button>
            {canCancel && !confirmCancel && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
              >
                <AppIcon name="xmark" className="text-[10px]" aria-hidden="true" />
                Cancel Order
              </button>
            )}
            {canCancel && confirmCancel && (
              <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1">
                <span className="text-[11px] font-semibold text-rose-800">Cancel order?</span>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {cancelling ? "Cancelling..." : "Yes"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  disabled={cancelling}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Keep
                </button>
              </div>
            )}
          </div>
        </div>
        {cancelError && <ResponseAlert message={cancelError} variant="error" className="mt-3" />}

        {/* Expanded details */}
        {expanded && (
          <div className="mt-4 space-y-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
            {/* All items */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Items Ordered</p>
              <div className="space-y-2">
                {order.order_items.map((item) => (
                  <div key={item.order_item_id} className="flex items-center gap-3 rounded-lg bg-white p-2.5 border border-slate-200">
                    {item.order_item_thumbnail ? (
                      <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 flex-shrink-0">
                        <Image src={item.order_item_thumbnail} alt={item.order_item_name ?? "Item"} fill className="object-cover" sizes="48px" unoptimized={shouldUnoptimizeImage(item.order_item_thumbnail)} />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                        <AppIcon name="box" className="text-slate-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 line-clamp-1">{item.order_item_name ?? item.product_id}</p>
                      <p className="text-xs text-slate-500">
                        Qty {item.order_item_quantity} × {formatMoney(item.order_item_price, item.order_item_currency ?? currency)}
                      </p>
                    </div>
                    <p className="flex-shrink-0 text-sm font-bold text-slate-900">
                      {formatMoney(item.order_item_total_amount, item.order_item_currency ?? currency)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Address */}
            <div>
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">Delivery Address</p>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-sm font-semibold text-slate-800">
                  {order.order_shipping_address?.address_recipient_name || "Customer"} · {order.order_shipping_address?.address_phone_number || "Phone not provided"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {[
                    order.order_shipping_address?.address_line_1,
                    order.order_shipping_address?.address_line_2,
                    order.order_shipping_address?.address_city,
                    order.order_shipping_address?.address_state,
                    order.order_shipping_address?.address_pin_code ? `PIN: ${order.order_shipping_address.address_pin_code}` : "",
                    order.order_shipping_address?.address_country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
            </div>

            {/* Order meta */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Order ID</p>
                <p className="mt-0.5 text-xs font-mono font-semibold text-slate-700 break-all">{order.order_id}</p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Placed On</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-700">{formatDate(order.order_created_at)}</p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Payment</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-700">
                  {PAYMENT_METHOD_LABELS[order.order_payment_method] ?? order.order_payment_method}
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Delivery Status</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      order.order_shipping_status === "delivered"
                        ? "bg-emerald-500"
                        : order.order_shipping_status === "failed"
                        ? "bg-rose-500"
                        : "bg-blue-500 animate-pulse"
                    }`}
                  />
                  <p className="text-xs font-semibold text-slate-800 capitalize">
                    {order.order_shipping_status ? order.order_shipping_status.replace(/_/g, " ") : "In Processing"}
                  </p>
                </div>
              </div>
            </div>

            {/* Review prompt */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Reviews &amp; Ratings</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {shopMeta?.logo ? (
                      <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        <Image src={shopMeta.logo} alt={shopMeta.name} fill className="object-cover" sizes="40px" unoptimized={shouldUnoptimizeImage(shopMeta.logo)} />
                      </div>
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                        <AppIcon name="store" className="text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wide text-slate-500">Shop</p>
                      <p className="line-clamp-1 text-sm font-semibold text-slate-900">{shopMeta?.name ?? "Order Shop"}</p>
                      <p className="text-[11px] text-slate-500">Rate the overall store experience</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onReviewShop(order)}
                    disabled={!canReviewOrder || !shopMeta || shopReviewed}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      !canReviewOrder || !shopMeta
                        ? "border-slate-200 bg-slate-100 text-slate-400"
                        : shopReviewed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    {shopReviewed ? (
                      <AppIcon name="circle-check" className="text-[10px]" />
                    ) : (
                      <AppIcon name="star" className="text-[10px]" />
                    )}
                    {shopReviewed ? "Reviewed" : "Rate shop"}
                  </button>
                </div>

                {order.order_items.map((item) => {
                  const productKey = buildReviewKey("product", item.product_id);
                  const productReviewed = Boolean(reviewedTargets[productKey]);
                  const productBusy = reviewBusyKey === productKey;

                  return (
                    <div key={`review-${item.order_item_id}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {item.order_item_thumbnail ? (
                          <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                            <Image src={item.order_item_thumbnail} alt={item.order_item_name ?? "Product"} fill className="object-cover" sizes="40px" unoptimized={shouldUnoptimizeImage(item.order_item_thumbnail)} />
                          </div>
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                            <AppIcon name="box" className="text-slate-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-wide text-slate-500">Product</p>
                          <p className="line-clamp-1 text-sm font-semibold text-slate-900">{item.order_item_name ?? item.product_id}</p>
                          <p className="text-[11px] text-slate-500">Share product feedback</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onReviewProduct(order, item)}
                        disabled={!canReviewOrder || productReviewed || productBusy}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          !canReviewOrder
                            ? "border-slate-200 bg-slate-100 text-slate-400"
                            : productReviewed
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        {productBusy ? (
                          <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-500 border-t-transparent" />
                        ) : productReviewed ? (
                          <AppIcon name="circle-check" className="text-[10px]" />
                        ) : (
                          <AppIcon name="star" className="text-[10px]" />
                        )}
                        {productReviewed ? "Reviewed" : "Rate product"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
});

// ─── Booking Status Config ────────────────────────────────────────────────────
const BOOKING_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; icon: string; step: number }> = {
  pending:           { label: "Pending",       color: "text-amber-700",   bg: "bg-amber-50",   border: "border-amber-200",   icon: "fa-solid fa-clock",          step: 0 },
  confirmed:         { label: "Confirmed",     color: "text-blue-700",    bg: "bg-blue-50",    border: "border-blue-200",    icon: "fa-solid fa-circle-check",   step: 1 },
  executor_assigned: { label: "Assigned",      color: "text-indigo-700",  bg: "bg-indigo-50",  border: "border-indigo-200",  icon: "fa-solid fa-user-check",     step: 2 },
  in_progress:       { label: "In Progress",   color: "text-amber-800",   bg: "bg-amber-50",   border: "border-amber-200",   icon: "fa-solid fa-person-digging", step: 3 },
  paused:            { label: "Paused",        color: "text-orange-700",  bg: "bg-orange-50",  border: "border-orange-200",  icon: "fa-solid fa-clock",          step: 3 },
  completed:         { label: "Completed",     color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", icon: "fa-solid fa-circle-check",   step: 4 },
  cancelled:         { label: "Cancelled",     color: "text-rose-700",    bg: "bg-rose-50",    border: "border-rose-200",    icon: "fa-solid fa-ban",            step: -1 },
  failed:            { label: "Failed",        color: "text-rose-700",    bg: "bg-rose-50",    border: "border-rose-200",    icon: "fa-solid fa-xmark-circle",   step: -1 },
};

const BOOKING_STEPS = ["pending", "confirmed", "executor_assigned", "in_progress", "completed"];

function parseBookingNotes(notes?: string | null): Record<string, string> {
  if (!notes) return {};
  const result: Record<string, string> = {};
  const parts = notes.split(" | ");
  for (const part of parts) {
    const colonIdx = part.indexOf(": ");
    if (colonIdx !== -1) {
      const key = part.slice(0, colonIdx).trim();
      const val = part.slice(colonIdx + 2).trim();
      result[key] = val;
    }
  }
  return result;
}

// ─── Booking Card ─────────────────────────────────────────────────────────────
interface BookingCardProps {
  booking: BuyerBooking;
}

const BookingCard = React.memo(function BookingCard({ booking }: BookingCardProps) {
  const [expanded, setExpanded] = useState(false);
  const normalizedStatus = String(booking.status || "pending").toLowerCase();
  const cfg = BOOKING_STATUS_CONFIG[normalizedStatus] ?? BOOKING_STATUS_CONFIG.pending;
  const parsedNotes = parseBookingNotes(booking.notes);
  const isCancelled = normalizedStatus === "cancelled" || normalizedStatus === "failed";
  const isTerminalBooking = isCancelled || normalizedStatus === "completed";
  const activeServiceOtp = !isTerminalBooking ? booking.service_otp || null : null;
  const currentStep = cfg.step;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      {/* ── Header ── */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${cfg.bg} ${cfg.border}`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className={`flex h-7 w-7 items-center justify-center rounded-full ${cfg.bg} ${cfg.border} border`}>
            <AppIcon name={`${cfg.icon} text-xs ${cfg.color}`} />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Booking #{booking.booking_id.slice(0, 8).toUpperCase()}
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cfg.bg} ${cfg.border} ${cfg.color}`}>
          <AppIcon name={`${cfg.icon} text-[9px]`} />
          {cfg.label}
        </span>
      </div>

      <div className="p-5">
        {/* ── Booking Progress Timeline ── */}
        {!isCancelled && (
          <div className="mb-4 flex items-center gap-1">
            {BOOKING_STEPS.map((step, idx) => {
              const stepCfg = BOOKING_STATUS_CONFIG[step];
              const done = idx <= currentStep;
              const active = idx === currentStep;
              return (
                <div key={step} className="flex flex-1 items-center">
                  <div className="flex flex-col items-center gap-1">
                    <div className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] transition-all ${
                      done
                        ? active
                          ? "border-primary bg-primary text-white shadow-sm shadow-primary/30"
                          : "border-emerald-500 bg-emerald-500 text-white"
                        : "border-slate-300 bg-white text-slate-400"
                    }`}>
                      {done && !active ? <AppIcon name="check" className="text-[8px]" /> : <AppIcon name={`${stepCfg.icon} text-[8px]`} />}
                    </div>
                    <span className={`whitespace-nowrap text-[9px] font-semibold ${done ? (active ? "text-primary" : "text-emerald-600") : "text-slate-400"}`}>
                      {stepCfg.label}
                    </span>
                  </div>
                  {idx < BOOKING_STEPS.length - 1 && (
                    <div className={`mx-1 h-0.5 flex-1 rounded-full ${idx < currentStep ? "bg-emerald-400" : "bg-slate-200"}`} />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ── Service Info & Details ── */}
        {activeServiceOtp && (
          <div className="mb-4">
            <CompletionOtpHighlight
              otpCode={activeServiceOtp}
              otpKind="service_otp"
              bookingId={booking.booking_id}
              serviceName={booking.service_name || undefined}
              agentName={booking.executor_name || undefined}
              agentPhone={booking.executor_phone || undefined}
              expiresAt={booking.service_otp_expires_at || undefined}
              compact
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900">{booking.service_name || `Service #${booking.service_id.slice(0, 8)}`}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <AppIcon name="calendar" className="text-slate-400" />
                {booking.booking_date ? formatDate(booking.booking_date) : "Date not set"}
              </span>
              <span className="inline-flex items-center gap-1">
                <AppIcon name="clock" className="text-slate-400" />
                {booking.time_slot}
              </span>
            </div>
          </div>
          <p className="text-base font-bold text-slate-900">
            {formatMoney(booking.price ?? 0, (booking as BuyerBooking & { currency?: string }).currency || "INR")}
          </p>
        </div>

        {/* ── Summary footer & toggle ── */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div>
            {parsedNotes["Type"] && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                <AppIcon name={`${parsedNotes["Type"] === "online" ? "fa-solid fa-video" : parsedNotes["Type"] === "on_site" ? "fa-solid fa-house" : "fa-solid fa-store"} text-slate-500`} />
                <span className="capitalize">{parsedNotes["Type"]?.replace(/_/g, " ")}</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300"
          >
            <AppIcon name={`fa-solid ${expanded ? "fa-chevron-up" : "fa-chevron-down"} text-[10px]`} />
            {expanded ? "Hide Details" : "View Details"}
          </button>
        </div>

        {/* ── Expanded Details ── */}
        {expanded && (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            {Object.keys(parsedNotes).length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {parsedNotes["Package"] && (
                  <div className="rounded-lg bg-white p-3 border border-slate-200">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">Package</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-700">{parsedNotes["Package"]}</p>
                  </div>
                )}
                {parsedNotes["Contact"] && (
                  <div className="rounded-lg bg-white p-3 border border-slate-200">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">Contact</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-700">{parsedNotes["Contact"]}</p>
                  </div>
                )}
                {parsedNotes["Location"] && (
                  <div className="rounded-lg bg-white p-3 border border-slate-200">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">Location</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-700">{parsedNotes["Location"]}</p>
                  </div>
                )}
                {parsedNotes["Notes"] && (
                  <div className="rounded-lg bg-white p-3 border border-slate-200 sm:col-span-2">
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">Special Instructions</p>
                    <p className="mt-0.5 text-xs text-slate-700">{parsedNotes["Notes"]}</p>
                  </div>
                )}
              </div>
            )}
            {Object.keys(parsedNotes).length === 0 && booking.notes && (
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Notes</p>
                <p className="mt-0.5 text-xs text-slate-700">{booking.notes}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Booking ID</p>
                <p className="mt-0.5 text-xs font-mono font-semibold text-slate-700 break-all">{booking.booking_id}</p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Completion</p>
                <p className="mt-0.5 text-xs font-semibold capitalize text-slate-700">{booking.completion_status}</p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Booked On</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-700">{formatDate(booking.booking_created_at)}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
});

// ─── Main Page ────────────────────────────────────────────────────────────────
function OrdersPageContent() {
  const searchParams = useSearchParams();
  const justPlaced = searchParams?.get("placed") === "1";
  const tabParam = searchParams?.get("tab");

  const [activeTab, setActiveTab] = useState<OrdersActiveTab>(() => {
    if (tabParam === "bookings") return "bookings";
    return "orders";
  });

  useEffect(() => {
    if (tabParam === "bookings" || tabParam === "orders") {
      setActiveTab(tabParam as OrdersActiveTab);
    }
  }, [tabParam]);

  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [bookings, setBookings] = useState<BuyerBooking[]>([]);
  const [trackingOrder, setTrackingOrder] = useState<BuyerOrder | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<BuyerOrder | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMsg] = useState(justPlaced ? "🎉 Your order has been placed successfully!" : "");
  const [reviewNotice, setReviewNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [reviewState, setReviewState] = useState<{
    open: boolean;
    loading: boolean;
    target: ReviewTarget | null;
    eligibility: ReviewEligibility | null;
  }>({
    open: false,
    loading: false,
    target: null,
    eligibility: null,
  });
  const [reviewedTargets, setReviewedTargets] = useState<Record<string, boolean>>({});
  const [ordersPage, setOrdersPage] = useState(1);
  const [bookingsPage, setBookingsPage] = useState(1);
  const productCacheRef = useRef<Record<string, ProductData>>({});
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Network Request Cancellation & Clean Unmount Abort
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    let isMounted = true;

    async function fetchData() {
      setIsLoading(true);
      setError("");
      try {
        const [ordersRes, bookingsRes] = await Promise.all([
          buyerApi.getOrders({ signal: controller.signal }),
          buyerApi.getBookings({ signal: controller.signal }),
        ]);
        if (!controller.signal.aborted && isMounted) {
          setOrders(ordersRes?.data?.items ?? []);
          setBookings(bookingsRes?.data?.items ?? []);
        }
      } catch (err: unknown) {
        if (!controller.signal.aborted && isMounted) {
          const message = err instanceof Error ? err.message : "Failed to load your orders.";
          setError(message);
        }
      } finally {
        if (!controller.signal.aborted && isMounted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    void fetchData();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [refreshTrigger]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  const handleOpenInvoice = useCallback((order: BuyerOrder) => {
    setInvoiceOrder(order);
  }, []);

  // Real-time order, booking, and OTP notification updates via WebSocket
  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const socket = connectSocket(token);
    if (!socket) return;

    const unsubscribeOrder = onSocketEvent<{
      order_id: string;
      status: string;
      shipping_status?: string;
      payment_status?: string;
      delivery_id?: string | null;
      agent_name?: string | null;
      delivery_otp?: string | null;
    }>("order:status_updated", (data) => {
      const targetId = String(data.order_id || "").toLowerCase();
      if (!targetId) return;
      const nextStatus = String(data.status || "").toLowerCase();
      const isTerminal = ["delivered", "cancelled", "returned", "refunded"].includes(nextStatus);

      setOrders((prev) =>
        prev.map((order) =>
          String(order.order_id || "").toLowerCase() === targetId
            ? {
                ...order,
                order_status: data.status,
                order_shipping_status: data.shipping_status || order.order_shipping_status,
                order_payment_status: data.payment_status || order.order_payment_status,
                delivery_id: data.delivery_id !== undefined ? data.delivery_id : order.delivery_id,
                delivery_agent_name: data.agent_name || order.delivery_agent_name,
                delivery_otp: isTerminal ? null : data.delivery_otp || order.delivery_otp,
              }
            : order,
        ),
      );

      setTrackingOrder((current) => {
        if (current && String(current.order_id || "").toLowerCase() === targetId) {
          return {
            ...current,
            order_status: data.status,
            order_shipping_status: data.shipping_status || current.order_shipping_status,
            order_payment_status: data.payment_status || current.order_payment_status,
            delivery_agent_name: data.agent_name || current.delivery_agent_name,
            delivery_otp: isTerminal ? null : data.delivery_otp || current.delivery_otp,
          };
        }
        return current;
      });
    });

    const unsubscribeBooking = onSocketEvent<{
      booking_id: string;
      status: string;
      completion_status?: string;
      payment_status?: string;
      executor_name?: string | null;
    }>("booking:status_updated", (data) => {
      const targetId = String(data.booking_id || "").toLowerCase();
      if (!targetId) return;
      const nextStatus = String(data.status || "").toLowerCase();
      const isTerminal = ["completed", "cancelled", "failed"].includes(nextStatus);

      setBookings((prev) =>
        prev.map((booking) =>
          String(booking.booking_id || "").toLowerCase() === targetId
            ? {
                ...booking,
                status: data.status,
                completion_status: data.completion_status || booking.completion_status,
                payment_status: data.payment_status || booking.payment_status,
                executor_name: data.executor_name || booking.executor_name,
                service_otp: isTerminal ? null : booking.service_otp,
              }
            : booking,
        ),
      );
    });

    const unsubscribeNotification = onSocketEvent<unknown>("notifications:new", (rawPayload) => {
      const payloadObj =
        rawPayload && typeof rawPayload === "object" ? (rawPayload as Record<string, unknown>) : {};
      const notif = normalizeNotificationRecord(payloadObj.notification ?? rawPayload);
      const otp = extractCompletionOtpDetails(notif);
      if (!otp.isOtp || !otp.isActive) return;

      if (otp.otpKind === "delivery_otp") {
        const orderKeys = [otp.orderId, otp.orderNumber].filter(Boolean).map((v) => String(v).toLowerCase());
        setOrders((prev) =>
          prev.map((order) => {
            const matches =
              orderKeys.includes(String(order.order_id || "").toLowerCase()) ||
              orderKeys.includes(String(order.order_number || "").toLowerCase());
            return matches
              ? {
                  ...order,
                  delivery_otp: otp.otpCode,
                  delivery_otp_expires_at: otp.expiresAt || null,
                  delivery_agent_name: otp.agentName || order.delivery_agent_name || null,
                }
              : order;
          }),
        );
      } else if (otp.otpKind === "service_otp" && otp.bookingId) {
        const targetBookingId = otp.bookingId.toLowerCase();
        setBookings((prev) =>
          prev.map((booking) =>
            String(booking.booking_id || "").toLowerCase() === targetBookingId
              ? {
                  ...booking,
                  service_otp: otp.otpCode,
                  service_otp_expires_at: otp.expiresAt || null,
                  executor_name: otp.agentName || booking.executor_name || null,
                  executor_phone: otp.agentPhone || booking.executor_phone || null,
                }
              : booking,
          ),
        );
      }
    });

    return () => {
      unsubscribeOrder();
      unsubscribeBooking();
      unsubscribeNotification();
    };
  }, []);

  // Synchronize trackingOrder with URL query parameter so refreshing keeps track modal open
  const handleTrackOrder = useCallback((order: BuyerOrder) => {
    setTrackingOrder(order);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("order_id", order.order_id || order.order_number || "");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  const handleCloseTrackOrder = useCallback(() => {
    setTrackingOrder(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("order_id");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  // Track if initial URL param has been processed to prevent reopening on manual data refresh
  const hasAutoOpenedRef = useRef(false);

  // Auto-open tracking modal if order_id is in URL query parameters on initial page load / refresh
  useEffect(() => {
    if (hasAutoOpenedRef.current) return;
    const target_order_id = searchParams?.get("order_id");
    if (!target_order_id) return;

    if (orders.length > 0) {
      const normalizedTarget = target_order_id.trim().toLowerCase();
      const found = orders.find(
        (o) =>
          String(o.order_id || "").toLowerCase() === normalizedTarget ||
          String(o.order_number || "").toLowerCase() === normalizedTarget
      );
      if (found) {
        setTrackingOrder(found);
        hasAutoOpenedRef.current = true;
      } else {
        // Fallback: If not in preloaded list, fetch the specific order directly
        void buyerApi
          .getOrderById(target_order_id)
          .then((res) => {
            const fetched = res?.data?.order;
            if (fetched && fetched.order_id) {
              setTrackingOrder(fetched);
              hasAutoOpenedRef.current = true;
            }
          })
          .catch(() => {
            // Ignore if order does not exist
          });
      }
    }
  }, [searchParams, orders]);

  // Keep trackingOrder in sync with latest order data when orders list refreshes
  useEffect(() => {
    if (!trackingOrder) return;
    const updated = orders.find(
      (o) =>
        String(o.order_id || "").toLowerCase() === String(trackingOrder.order_id || "").toLowerCase()
    );
    if (updated && updated !== trackingOrder) {
      setTrackingOrder(updated);
    }
  }, [orders, trackingOrder]);


  const handleCancelled = useCallback((order_id: string) => {
    setOrders((prev) => prev.map((o) => (o.order_id === order_id ? { ...o, order_status: "cancelled" } : o)));
  }, []);

  const resolveShopMeta = useCallback(
    (order: BuyerOrder) => {
      const shop_id = order.shop_id;
      if (!shop_id) {
        return null;
      }

      const extendedOrder = order as BuyerOrder & {
        shop_name?: string;
        shop_logo_url?: string;
        shop_summary?: {
          shop_id?: string;
          shop_name?: string;
          shop_slug?: string;
          shop_logo_url?: string;
        } | null;
      };
      return {
        shop_id,
        name: extendedOrder.shop_summary?.shop_name || extendedOrder.shop_name || "Shop",
        logo: extendedOrder.shop_summary?.shop_logo_url || extendedOrder.shop_logo_url,
        seller_id: order.seller_id,
      };
    },
    [],
  );

  const loadProductById = useCallback(async (product_id: string) => {
    if (!product_id) return null;
    if (productCacheRef.current[product_id]) {
      return productCacheRef.current[product_id];
    }

    const product = await getProductById(product_id);
    if (product) {
      productCacheRef.current[product_id] = product;
    }

    return product ?? null;
  }, []);

  const openReviewTarget = useCallback(async (target: ReviewTarget) => {
    setReviewNotice(null);
    setReviewState({ open: true, loading: true, target, eligibility: null });

    try {
      const result = (await checkReviewEligibility(target.entityType, target.entityId)) as {
        data?: { can_review?: boolean; existing_review_id?: string | null; eligibility_reason?: string };
        can_review?: boolean;
        existing_review_id?: string | null;
        eligibility_reason?: string;
      };
      const data = result?.data || result;
      const eligibility: ReviewEligibility = {
        canReview: data?.can_review ?? true,
        existingReviewId: data?.existing_review_id || null,
        eligibilityReason: data?.eligibility_reason || "",
      };

      setReviewState((prev) => ({ ...prev, loading: false, eligibility }));

      if (eligibility.existingReviewId) {
        setReviewedTargets((prev) => ({ ...prev, [target.key]: true }));
      }
    } catch {
      setReviewState((prev) => ({
        ...prev,
        loading: false,
        eligibility: { canReview: true, existingReviewId: null },
      }));
    }
  }, []);

  const handleReviewShop = useCallback(
    async (order: BuyerOrder) => {
      const shopMeta = resolveShopMeta(order);

      if (!shopMeta) {
        setReviewNotice({ type: "error", message: "Shop details are unavailable for this order." });
        return;
      }

      await openReviewTarget({
        key: buildReviewKey("shop", shopMeta.shop_id),
        entityType: "shop",
        entityId: shopMeta.shop_id,
        shop_id: shopMeta.shop_id,
        seller_id: shopMeta.seller_id,
        order_id: order.order_id,
        label: shopMeta.name,
        subtitle: "Shop review",
        thumbnail: shopMeta.logo,
      });
    },
    [openReviewTarget, resolveShopMeta],
  );

  const handleReviewProduct = useCallback(
    async (order: BuyerOrder, item: BuyerOrderItem) => {
      const product = await loadProductById(item.product_id);

      if (!product) {
        setReviewNotice({ type: "error", message: "Product details are unavailable for this order item." });
        return;
      }

      const product_id = product.product_id || item.product_id;
      const shop_id = product.shop_id || order.shop_id || "";

      await openReviewTarget({
        key: buildReviewKey("product", product_id),
        entityType: "product",
        entityId: product_id,
        shop_id,
        seller_id: product.seller_id ?? order.seller_id,
        order_id: order.order_id,
        label: product.product_name || item.order_item_name,
        subtitle: item.order_item_name ?? product.product_name,
        thumbnail: product.product_images?.[0] ?? product.media?.thumbnail ?? item.order_item_thumbnail ?? undefined,
      });
    },
    [loadProductById, openReviewTarget],
  );

  const handleSubmitReview = async (data: {
    review_rating: number;
    review_title: string;
    review_description: string;
    review_images: string[];
  }) => {
    if (!reviewState.target) {
      throw new Error("Review target is unavailable.");
    }

    try {
      await createReview({
        review_entity_type: reviewState.target.entityType,
        review_entity_id: reviewState.target.entityId,
        shop_id: reviewState.target.shop_id,
        seller_id: reviewState.target.seller_id,
        order_id: reviewState.target.order_id,
        review_rating: data.review_rating,
        review_title: data.review_title,
        review_description: data.review_description,
        review_images: data.review_images,
      });

      setReviewedTargets((prev) => ({ ...prev, [reviewState.target!.key]: true }));
      setReviewNotice({ type: "success", message: "Thanks for your feedback. Your review is live." });
      setReviewState({ open: false, loading: false, target: null, eligibility: null });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to submit review.";
      throw new Error(message);
    }
  };

  const reviewBusyKey = reviewState.loading ? reviewState.target?.key ?? null : null;

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const s = String(o.order_status || "").toLowerCase();
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && ["pending", "confirmed", "processing", "packed"].includes(s)) ||
        (statusFilter === "in_transit" && ["pickup_requested", "shipped", "out_for_delivery"].includes(s)) ||
        (statusFilter === "delivered" && s === "delivered") ||
        (statusFilter === "cancelled" && ["cancelled", "returned", "refunded"].includes(s));

      const matchesSearch =
        !searchQuery ||
        o.order_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.order_items.some((i) => (i.order_item_name ?? i.product_id).toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  const ORDERS_PAGE_SIZE = 20;
  const totalOrdersPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PAGE_SIZE));
  const safeOrdersPage = Math.min(ordersPage, totalOrdersPages);
  const paginatedOrders = useMemo(
    () =>
      filteredOrders.slice(
        (safeOrdersPage - 1) * ORDERS_PAGE_SIZE,
        safeOrdersPage * ORDERS_PAGE_SIZE,
      ),
    [filteredOrders, safeOrdersPage],
  );

  const totalBookingsPages = Math.max(1, Math.ceil(bookings.length / ORDERS_PAGE_SIZE));
  const safeBookingsPage = Math.min(bookingsPage, totalBookingsPages);
  const paginatedBookings = useMemo(
    () =>
      bookings.slice(
        (safeBookingsPage - 1) * ORDERS_PAGE_SIZE,
        safeBookingsPage * ORDERS_PAGE_SIZE,
      ),
    [bookings, safeBookingsPage],
  );

  const activeCount = useMemo(
    () => orders.filter((o) => ["pending", "confirmed", "processing", "packed"].includes(String(o.order_status || "").toLowerCase())).length,
    [orders],
  );
  const inTransitCount = useMemo(
    () => orders.filter((o) => ["pickup_requested", "shipped", "out_for_delivery"].includes(String(o.order_status || "").toLowerCase())).length,
    [orders],
  );
  const deliveredCount = useMemo(
    () => orders.filter((o) => String(o.order_status || "").toLowerCase() === "delivered").length,
    [orders],
  );
  const cancelledCount = useMemo(
    () => orders.filter((o) => ["cancelled", "returned", "refunded"].includes(String(o.order_status || "").toLowerCase())).length,
    [orders],
  );

  const STATUS_FILTER_OPTS: { value: StatusFilter; label: string; count: number }[] = useMemo(
    () => [
      { value: "all", label: "All Orders", count: orders.length },
      { value: "active", label: "In Progress", count: activeCount },
      { value: "in_transit", label: "In Transit", count: inTransitCount },
      { value: "delivered", label: "Delivered", count: deliveredCount },
      { value: "cancelled", label: "Cancelled / Returns", count: cancelledCount },
    ],
    [orders.length, activeCount, inTransitCount, deliveredCount, cancelledCount],
  );

  return (
    <RequireAuth>
      <AccountPageShell
        title="My Orders & Bookings"
        subtitle="Track your product orders and service bookings in one place."
      >
        {successMsg && (
          <ResponseAlert message={successMsg} variant="success" className="mb-4" />
        )}
        <ResponseAlert message={error} variant="error" className="mb-4" />
        {reviewNotice && (
          <ResponseAlert message={reviewNotice.message} variant={reviewNotice.type} className="mb-4" />
        )}

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Keep track of ratings you have submitted.</p>
          <Link
            href="/reviews"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300"
          >
            <AppIcon name="star" />
            Review History
          </Link>
        </div>

        {/* Tab Switcher */}
        <div className="mb-5 flex gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm w-fit">
          {(["orders", "bookings"] as OrdersActiveTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                activeTab === tab
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-transparent text-slate-600 hover:bg-slate-100"
              }`}
            >
              <AppIcon name={tab === "orders" ? "fa-solid fa-box" : "fa-solid fa-calendar-check"} />
              {tab === "orders" ? "My Orders" : "My Bookings"}
              {tab === "orders" && orders.length > 0 && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${activeTab === "orders" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}>
                  {orders.length}
                </span>
              )}
              {tab === "bookings" && bookings.length > 0 && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${activeTab === "bookings" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"}`}>
                  {bookings.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Orders Tab */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <AppIcon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                <input
                  type="text"
                  aria-label="Search orders or products"
                  placeholder="Search orders or products…"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setOrdersPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {STATUS_FILTER_OPTS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.value);
                      setOrdersPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      statusFilter === opt.value
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        statusFilter === opt.value
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {opt.count}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing || isLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  title="Refresh order status"
                >
                  <AppIcon name={`fa-solid fa-rotate ${isRefreshing ? "animate-spin text-primary" : "text-slate-400"}`} />
                  {isRefreshing ? "Refreshing…" : "Refresh"}
                </button>
              </div>
            </div>

            {isLoading ? (
              <OrderRowSkeleton />
            ) : filteredOrders.length > 0 ? (
              <>
                <div className="space-y-4">
                  {paginatedOrders.map((order) => (
                    <OrderCard
                      key={order.order_id}
                      order={order}
                      onCancel={handleCancelled}
                      onTrackOrder={handleTrackOrder}
                      onOpenInvoice={handleOpenInvoice}
                      onReviewShop={handleReviewShop}
                      onReviewProduct={handleReviewProduct}
                      resolveShopMeta={resolveShopMeta}
                      reviewedTargets={reviewedTargets}
                      reviewBusyKey={reviewBusyKey}
                    />
                  ))}
                </div>
                <Pagination
                  currentPage={safeOrdersPage}
                  totalPages={totalOrdersPages}
                  onPageChange={setOrdersPage}
                  className="mt-4"
                />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                  <AppIcon name="box-open" className="text-2xl text-slate-400" />
                </div>
                <p className="text-base font-semibold text-slate-700">
                  {searchQuery || statusFilter !== "all" ? "No orders match your filters." : "No orders yet."}
                </p>
                <p className="mt-1 text-sm text-slate-500">Your product orders will appear here once placed.</p>
                <Link
                  href="/"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                >
                  <AppIcon name="bag-shopping" />
                  Start Shopping
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Bookings Tab */}
        {activeTab === "bookings" && (
          <div className="space-y-4">
            {isLoading ? (
              <OrderRowSkeleton />
            ) : bookings.length > 0 ? (
              <>
                {paginatedBookings.map((booking) => (
                  <BookingCard key={booking.booking_id} booking={booking} />
                ))}
                <Pagination
                  currentPage={safeBookingsPage}
                  totalPages={totalBookingsPages}
                  onPageChange={setBookingsPage}
                  className="mt-4"
                />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                  <AppIcon name="calendar-xmark" className="text-2xl text-slate-400" />
                </div>
                <p className="text-base font-semibold text-slate-700">No service bookings yet.</p>
                <p className="mt-1 text-sm text-slate-500">Book a service and it will appear here for tracking.</p>
                <Link
                  href="/services"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                >
                  <AppIcon name="calendar-plus" />
                  Browse Services
                </Link>
              </div>
            )}
          </div>
        )}

        {reviewState.open && reviewState.target && (
          <Modal
            isOpen={true}
            onClose={() => setReviewState({ open: false, loading: false, target: null, eligibility: null })}
            title="Rate your order"
            description="Share feedback for this purchase."
            maxWidthClass="max-w-2xl"
          >
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              {reviewState.target.thumbnail ? (
                <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <Image src={reviewState.target.thumbnail} alt={reviewState.target.label} fill sizes="48px" className="object-cover" unoptimized={shouldUnoptimizeImage(reviewState.target.thumbnail)} />
                </div>
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white">
                  <AppIcon name="star" className="text-slate-400" aria-hidden="true" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wide text-slate-500">{reviewState.target.entityType} review</p>
                <p className="line-clamp-1 text-sm font-semibold text-slate-900">{reviewState.target.label}</p>
                {reviewState.target.order_id ? (
                  <p className="text-[11px] text-slate-500">Order #{reviewState.target.order_id.slice(0, 8).toUpperCase()}</p>
                ) : null}
              </div>
            </div>

            {reviewState.loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              </div>
            ) : reviewState.eligibility?.existingReviewId ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                You have already reviewed this item. Visit My Reviews to edit or manage your feedback.
                <div className="mt-2">
                  <Link href="/reviews" className="text-sm font-semibold text-emerald-800 hover:underline">
                    Go to My Reviews
                  </Link>
                </div>
              </div>
            ) : reviewState.eligibility && !reviewState.eligibility.canReview ? (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
                {reviewState.eligibility.eligibilityReason === "not_completed"
                  ? "Complete your order to unlock reviews for this item."
                  : "Reviews are currently locked for this item."}
              </div>
            ) : (
              <div className="mt-4">
                <ReviewForm onSubmit={handleSubmitReview} onCancel={() => setReviewState({ open: false, loading: false, target: null, eligibility: null })} />
              </div>
            )}
          </Modal>
        )}
        {trackingOrder && (
          <TrackOrderModal
            order={trackingOrder}
            onClose={handleCloseTrackOrder}
            onOpenInvoice={(o) => setInvoiceOrder(o)}
          />
        )}
        {invoiceOrder && (
          <OrderInvoiceModal
            order={invoiceOrder}
            shop={null}
            onClose={() => setInvoiceOrder(null)}
          />
        )}
      </AccountPageShell>
    </RequireAuth>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <AccountPageShell
          title="My Orders & Bookings"
          subtitle="Track your orders, view shipping status, and manage service appointments."
        >
          <OrderRowSkeleton />
        </AccountPageShell>
      }
    >
      <OrdersPageContent />
    </Suspense>
  );
}

