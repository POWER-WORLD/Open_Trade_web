"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { ReviewForm } from "@/features/reviews/components/ReviewForm";
import { checkReviewEligibility, createReview, type EntityType } from "@/features/reviews/api/reviewApi";
import { getAllShops } from "@/lib/shopData";
import { getProductById } from "@/lib/productData";
import { buyerApi } from "@/services/api";
import type { ProductData } from "@/types/product";
import type { ShopData } from "@/types/shop";

// ─── Types ────────────────────────────────────────────────────────────────────
type OrderAddress = {
  full_name: string;
  phone: string;
  address_line_1?: string;
  address_line: string;
  city: string;
  state: string;
  address_pin_code?: string;
  pincode: string;
  country: string;
};

type OrderItemType = {
  orderItemId: string;
  productId: string;
  quantity: number;
  price: number;
  totalPrice: number;
  title?: string;
  thumbnail?: string;
  itemType: string;
  currency?: string;
};

type Order = {
  orderId: string;
  sellerId: string;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryStatus: string;
  address: OrderAddress;
  createdAt: string;
  updatedAt: string;
  items: OrderItemType[];
};

type Booking = {
  bookingId: string;
  providerId: string;
  serviceId: string;
  bookingDate: string;
  timeSlot: string;
  price: number;
  status: string;
  paymentStatus: string;
  completionStatus: string;
  notes?: string;
  createdAt: string;
};

type ReviewTarget = {
  key: string;
  entityType: EntityType;
  entityId: string;
  shopId: string;
  sellerId?: string;
  orderId?: string;
  label: string;
  subtitle?: string;
  thumbnail?: string;
};

type ReviewEligibility = {
  canReview: boolean;
  existingReviewId: string | null;
  eligibilityReason?: string;
};

type ActiveTab = "orders" | "bookings";
type StatusFilter = "all" | "active" | "in_transit" | "delivered" | "cancelled";

// ─── Helpers ─────────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string; description: string }> = {
  pending:          { label: "Order Placed",      color: "text-amber-700",   bg: "bg-amber-50 border-amber-200",     icon: "fa-solid fa-clock",              description: "Your order has been received and is waiting for seller confirmation." },
  confirmed:        { label: "Confirmed",         color: "text-blue-700",    bg: "bg-blue-50 border-blue-200",       icon: "fa-solid fa-circle-check",       description: "Seller has confirmed your order." },
  processing:       { label: "Processing",        color: "text-indigo-700",  bg: "bg-indigo-50 border-indigo-200",   icon: "fa-solid fa-gears",              description: "Items are being picked and prepared in the warehouse." },
  packed:           { label: "Packed",            color: "text-violet-700",  bg: "bg-violet-50 border-violet-200",   icon: "fa-solid fa-box",                description: "Your package is packed and ready for carrier pickup." },
  pickup_requested: { label: "Pickup Requested",  color: "text-cyan-700",    bg: "bg-cyan-50 border-cyan-200",       icon: "fa-solid fa-dolly",              description: "Courier partner has been assigned for pickup." },
  shipped:          { label: "Shipped",           color: "text-purple-700",  bg: "bg-purple-50 border-purple-200",   icon: "fa-solid fa-truck-fast",         description: "Package has been dispatched and is on the way." },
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
function OrderTimeline({ status }: { status: string }) {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "cancelled") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3">
        <i className="fa-solid fa-ban text-rose-500 text-base" />
        <div>
          <span className="text-xs font-bold text-rose-800">Order Cancelled</span>
          <p className="text-[11px] text-rose-600">This order has been cancelled. If you were charged, a refund has been initiated.</p>
        </div>
      </div>
    );
  }

  if (normalized === "returned" || normalized === "refunded") {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-orange-50 border border-orange-200 px-4 py-3">
        <i className="fa-solid fa-rotate-left text-orange-500 text-base" />
        <div>
          <span className="text-xs font-bold text-orange-800">
            Order {normalized === "refunded" ? "Refunded" : "Returned"}
          </span>
          <p className="text-[11px] text-orange-600">Return and refund processing complete for this order.</p>
        </div>
      </div>
    );
  }

  const currentIdx = getMilestoneIndex(status);
  const cfg = STATUS_CONFIG[normalized] ?? STATUS_CONFIG.pending;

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
                    <i className="fa-solid fa-check text-[11px]" />
                  ) : (
                    <i className={`${milestone.icon} text-[11px]`} />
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
      <div className="flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5 text-xs text-slate-600">
        <i className={`${cfg.icon} text-slate-400 text-xs`} />
        <span>{cfg.description}</span>
      </div>
    </div>
  );
}

// ─── Order Card ───────────────────────────────────────────────────────────────
function OrderCard({
  order,
  onCancel,
  onReviewShop,
  onReviewProduct,
  resolveShopMeta,
  reviewedTargets,
  reviewBusyKey,
}: {
  order: Order;
  onCancel: (id: string) => void;
  onReviewShop: (order: Order) => void;
  onReviewProduct: (order: Order, item: OrderItemType) => void;
  resolveShopMeta: (order: Order) => { shopId: string; name: string; logo?: string; sellerId?: string } | null;
  reviewedTargets: Record<string, boolean>;
  reviewBusyKey: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const statusCfg = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending;
  const currency = order.items[0]?.currency ?? "USD";
  const canCancel = ["pending", "confirmed"].includes(order.status);
  const canReviewOrder = order.status === "delivered" || order.deliveryStatus === "delivered";
  const shopMeta = resolveShopMeta(order);
  const shopKey = shopMeta ? buildReviewKey("shop", shopMeta.shopId) : "";
  const shopReviewed = Boolean(shopKey && reviewedTargets[shopKey]);

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    setCancelling(true);
    try {
      await buyerApi.cancelOrder(order.orderId);
      onCancel(order.orderId);
    } catch {
      alert("Failed to cancel order. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Order #{order.orderId.slice(0, 8).toUpperCase()}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusCfg.bg} ${statusCfg.color}`}
          >
            <i className={`${statusCfg.icon} text-[10px]`} />
            {statusCfg.label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{formatDateTime(order.createdAt)}</span>
        </div>
      </div>

      <div className="p-5">
        {/* Status Timeline */}
        <div className="mb-4">
          <OrderTimeline status={order.status} />
        </div>

        {/* Items preview */}
        <div className="flex flex-wrap items-center gap-3">
          {order.items.slice(0, 3).map((item) => (
            <div key={item.orderItemId} className="flex items-center gap-2">
              {item.thumbnail ? (
                <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 flex-shrink-0">
                  <Image src={item.thumbnail} alt={item.title ?? "Item"} fill className="object-cover" sizes="40px" unoptimized />
                </div>
              ) : (
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                  <i className="fa-solid fa-box text-slate-400 text-sm" />
                </div>
              )}
              <div className="max-w-[120px]">
                <p className="line-clamp-1 text-xs font-semibold text-slate-800">{item.title ?? item.productId}</p>
                <p className="text-[10px] text-slate-500">Qty: {item.quantity}</p>
              </div>
            </div>
          ))}
          {order.items.length > 3 && (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              +{order.items.length - 3} more
            </span>
          )}
        </div>

        {/* Footer row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="space-y-0.5">
            <p className="text-xs text-slate-500">
              <i className="fa-solid fa-credit-card mr-1.5 text-slate-400" />
              {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}
              {" · "}
              <span className={order.paymentStatus === "paid" ? "text-emerald-600 font-semibold" : "text-amber-600 font-semibold"}>
                {order.paymentStatus === "paid" ? "Paid" : "Payment Pending"}
              </span>
            </p>
            <p className="text-base font-bold text-slate-900">
              {currency} {order.totalAmount.toFixed(2)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              title="Print Order Receipt"
            >
              <i className="fa-solid fa-file-invoice text-[10px] text-slate-500" />
              Invoice
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400"
            >
              <i className={`fa-solid ${expanded ? "fa-chevron-up" : "fa-chevron-down"} text-[10px]`} />
              {expanded ? "Hide Details" : "View Details"}
            </button>
            {canCancel && (
              <button
                type="button"
                onClick={handleCancel}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
              >
                {cancelling ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" /> : <i className="fa-solid fa-xmark text-[10px]" />}
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* Expanded details */}
        {expanded && (
          <div className="mt-4 space-y-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
            {/* All items */}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">Items Ordered</p>
              <div className="space-y-2">
                {order.items.map((item) => (
                  <div key={item.orderItemId} className="flex items-center gap-3 rounded-lg bg-white p-2.5 border border-slate-200">
                    {item.thumbnail ? (
                      <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 flex-shrink-0">
                        <Image src={item.thumbnail} alt={item.title ?? "Item"} fill className="object-cover" sizes="48px" unoptimized />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                        <i className="fa-solid fa-box text-slate-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 line-clamp-1">{item.title ?? item.productId}</p>
                      <p className="text-xs text-slate-500">
                        Qty {item.quantity} × {item.currency ?? currency} {item.price.toFixed(2)}
                      </p>
                    </div>
                    <p className="flex-shrink-0 text-sm font-bold text-slate-900">
                      {item.currency ?? currency} {item.totalPrice.toFixed(2)}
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
                  {order.address?.full_name || (order.address as any)?.fullName || "Customer"} · {order.address?.phone || "Phone not provided"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {[
                    order.address?.address_line_1 || order.address?.address_line || (order.address as any)?.addressLine,
                    order.address?.city,
                    order.address?.state,
                    (order.address?.address_pin_code || order.address?.pincode) ? `PIN: ${order.address?.address_pin_code || order.address?.pincode}` : "",
                    order.address?.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
            </div>

            {/* Order meta */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Order ID</p>
                <p className="mt-0.5 text-xs font-mono font-semibold text-slate-700 break-all">{order.orderId}</p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Placed On</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-700">{formatDate(order.createdAt)}</p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Delivery Status</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      order.deliveryStatus === "delivered"
                        ? "bg-emerald-500"
                        : order.deliveryStatus === "failed"
                        ? "bg-rose-500"
                        : "bg-blue-500 animate-pulse"
                    }`}
                  />
                  <p className="text-xs font-semibold text-slate-800 capitalize">
                    {order.deliveryStatus ? order.deliveryStatus.replace(/_/g, " ") : "In Processing"}
                  </p>
                </div>
              </div>
            </div>

            {/* Review prompt */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Rate your experience</p>
                  <p className="text-xs text-slate-600">
                    {canReviewOrder
                      ? "Share feedback on the shop and items from this order."
                      : "Reviews unlock once delivery is complete."}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${canReviewOrder ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-500"}`}>
                  {canReviewOrder ? "Delivered" : "Locked"}
                </span>
              </div>

              <div className="mt-3 grid gap-2 md:grid-cols-2">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-white p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {shopMeta?.logo ? (
                      <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        <Image src={shopMeta.logo} alt={shopMeta.name} fill className="object-cover" sizes="40px" unoptimized />
                      </div>
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                        <i className="fa-solid fa-store text-slate-400" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase tracking-wide text-amber-700">Shop</p>
                      <p className="line-clamp-1 text-sm font-semibold text-slate-900">{shopMeta?.name ?? "Shop"}</p>
                      <p className="text-[11px] text-slate-500">Rate the overall store experience</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onReviewShop(order)}
                    disabled={!canReviewOrder || !shopMeta?.shopId || shopReviewed || reviewBusyKey === shopKey}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      !canReviewOrder || !shopMeta?.shopId
                        ? "border-slate-200 bg-slate-100 text-slate-400"
                        : shopReviewed
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-amber-200 bg-amber-100 text-amber-800 hover:bg-amber-200"
                    }`}
                  >
                    {reviewBusyKey === shopKey ? (
                      <span className="h-3 w-3 animate-spin rounded-full border-2 border-amber-600 border-t-transparent" />
                    ) : shopReviewed ? (
                      <i className="fa-solid fa-circle-check text-[10px]" />
                    ) : (
                      <i className="fa-regular fa-star text-[10px]" />
                    )}
                    {shopReviewed ? "Reviewed" : "Rate shop"}
                  </button>
                </div>

                {order.items.map((item) => {
                  const productKey = buildReviewKey("product", item.productId);
                  const productReviewed = Boolean(reviewedTargets[productKey]);
                  const productBusy = reviewBusyKey === productKey;

                  return (
                    <div key={`review-${item.orderItemId}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {item.thumbnail ? (
                          <div className="relative h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                            <Image src={item.thumbnail} alt={item.title ?? "Product"} fill className="object-cover" sizes="40px" unoptimized />
                          </div>
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                            <i className="fa-solid fa-box text-slate-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-wide text-slate-500">Product</p>
                          <p className="line-clamp-1 text-sm font-semibold text-slate-900">{item.title ?? item.productId}</p>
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
                          <i className="fa-solid fa-circle-check text-[10px]" />
                        ) : (
                          <i className="fa-regular fa-star text-[10px]" />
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
}

// ─── Booking Status Config ────────────────────────────────────────────────────
const BOOKING_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; icon: string; step: number }> = {
  pending:     { label: "Pending",     color: "text-amber-700",   bg: "bg-amber-50",   border: "border-amber-200",   icon: "fa-solid fa-clock",          step: 0 },
  confirmed:   { label: "Confirmed",   color: "text-blue-700",    bg: "bg-blue-50",    border: "border-blue-200",    icon: "fa-solid fa-circle-check",   step: 1 },
  in_progress: { label: "In Progress", color: "text-violet-700",  bg: "bg-violet-50",  border: "border-violet-200",  icon: "fa-solid fa-person-digging", step: 2 },
  completed:   { label: "Completed",   color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", icon: "fa-solid fa-circle-check",   step: 3 },
  cancelled:   { label: "Cancelled",   color: "text-rose-700",    bg: "bg-rose-50",    border: "border-rose-200",    icon: "fa-solid fa-ban",            step: -1 },
};

const BOOKING_STEPS = ["pending", "confirmed", "in_progress", "completed"];

// Parse structured notes stored as "Package: X | Type: Y | Location: Z | Contact: N | Notes: ..."
function parseBookingNotes(notes?: string): Record<string, string> {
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
function BookingCard({ booking }: { booking: Booking }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = BOOKING_STATUS_CONFIG[booking.status] ?? BOOKING_STATUS_CONFIG.pending;
  const parsedNotes = parseBookingNotes(booking.notes);
  const isCancelled = booking.status === "cancelled";
  const currentStep = cfg.step;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      {/* ── Header ── */}
      <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 ${cfg.bg} ${cfg.border}`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className={`flex h-7 w-7 items-center justify-center rounded-full ${cfg.bg} ${cfg.border} border`}>
            <i className={`${cfg.icon} text-xs ${cfg.color}`} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Booking #{booking.bookingId.slice(0, 8).toUpperCase()}
            </p>
            {parsedNotes["Package"] && (
              <p className="text-[11px] font-semibold text-slate-600">{parsedNotes["Package"]}</p>
            )}
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cfg.bg} ${cfg.border} ${cfg.color}`}>
            <i className={`${cfg.icon} text-[9px]`} />
            {cfg.label}
          </span>
        </div>
        <span className="text-xs text-slate-500">{formatDateTime(booking.createdAt)}</span>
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
                      {done && !active ? <i className="fa-solid fa-check text-[8px]" /> : <i className={`${stepCfg.icon} text-[8px]`} />}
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
        {isCancelled && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2">
            <i className="fa-solid fa-ban text-rose-500" />
            <span className="text-xs font-semibold text-rose-700">This booking has been cancelled</span>
          </div>
        )}

        {/* ── Key Info Grid ── */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <i className="fa-regular fa-calendar text-sm text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wide text-slate-400">Booking Date</p>
              <p className="text-sm font-bold text-slate-900">{formatDate(booking.bookingDate)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <i className="fa-regular fa-clock text-sm text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wide text-slate-400">Time Slot</p>
              <p className="text-sm font-bold text-slate-900">{booking.timeSlot}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <i className="fa-solid fa-indian-rupee-sign text-sm text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wide text-slate-400">Amount</p>
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-bold text-slate-900">{Number(booking.price).toFixed(2)}</p>
                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${booking.paymentStatus === "paid" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                  {booking.paymentStatus === "paid" ? "Paid" : "Pending"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Footer row ── */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap gap-3 text-xs text-slate-500">
            {parsedNotes["Type"] && (
              <span className="inline-flex items-center gap-1">
                <i className={`${parsedNotes["Type"] === "online" ? "fa-solid fa-video" : parsedNotes["Type"] === "on_site" ? "fa-solid fa-house" : "fa-solid fa-store"} text-slate-400`} />
                <span className="capitalize">{parsedNotes["Type"]?.replace(/_/g, " ")}</span>
              </span>
            )}
            {parsedNotes["Location"] && parsedNotes["Location"] !== "Online" && (
              <span className="inline-flex items-center gap-1">
                <i className="fa-solid fa-location-dot text-slate-400" />
                <span className="max-w-[150px] truncate">{parsedNotes["Location"]}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <i className="fa-solid fa-rotate text-slate-400" />
              <span className="capitalize">{booking.completionStatus}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300"
          >
            <i className={`fa-solid ${expanded ? "fa-chevron-up" : "fa-chevron-down"} text-[10px]`} />
            {expanded ? "Hide Details" : "View Details"}
          </button>
        </div>

        {/* ── Expanded Details ── */}
        {expanded && (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            {/* Contact info & notes from parsedNotes */}
            {Object.keys(parsedNotes).length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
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
            {/* Raw notes fallback if not structured */}
            {Object.keys(parsedNotes).length === 0 && booking.notes && (
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Notes</p>
                <p className="mt-0.5 text-xs text-slate-700">{booking.notes}</p>
              </div>
            )}
            {/* Booking meta */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Booking ID</p>
                <p className="mt-0.5 text-xs font-mono font-semibold text-slate-700 break-all">{booking.bookingId}</p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-slate-200">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Booked On</p>
                <p className="mt-0.5 text-xs font-semibold text-slate-700">{formatDate(booking.createdAt)}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function OrdersPage() {
  const searchParams = useSearchParams();
  const justPlaced = searchParams?.get("placed") === "1";
  const tabParam = searchParams?.get("tab");

  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (tabParam === "bookings") return "bookings";
    return "orders";
  });

  useEffect(() => {
    if (tabParam === "bookings" || tabParam === "orders") {
      setActiveTab(tabParam as ActiveTab);
    }
  }, [tabParam]);

  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState(justPlaced ? "🎉 Your order has been placed successfully!" : "");
  const [reviewNotice, setReviewNotice] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [shopLookup, setShopLookup] = useState<Record<string, ShopData>>({});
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
  const productCacheRef = useRef<Record<string, ProductData>>({});

  const loadData = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError("");
    try {
      const [ordersRes, bookingsRes] = await Promise.all([buyerApi.getOrders(), buyerApi.getBookings()]);
      setOrders(ordersRes?.data?.items ?? []);
      setBookings(bookingsRes?.data?.items ?? []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load your orders.";
      setError(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const handleRefresh = useCallback(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (orders.length === 0) return;
    let active = true;

    const loadShopLookup = async () => {
      try {
        const shops = await getAllShops();
        if (!active) return;

        const lookup: Record<string, ShopData> = {};
        shops.forEach((shop) => {
          lookup[shop.id] = shop;
          if (shop.sellerId) lookup[shop.sellerId] = shop;
          if (shop.sellerUserId) lookup[shop.sellerUserId] = shop;
          if (shop.seller?.userId) lookup[shop.seller.userId] = shop;
          if (shop.seller?.user_id) lookup[shop.seller.user_id] = shop;
        });

        setShopLookup(lookup);
      } catch {
        // ignore lookup failures
      }
    };

    void loadShopLookup();
    return () => {
      active = false;
    };
  }, [orders.length]);

  const handleCancelled = useCallback((orderId: string) => {
    setOrders((prev) => prev.map((o) => (o.orderId === orderId ? { ...o, status: "cancelled" } : o)));
  }, []);

  const resolveShopMeta = useCallback(
    (order: Order) => {
      const sellerKey = order.sellerId;
      if (!sellerKey) return null;
      const shop = shopLookup[sellerKey];

      if (!shop) {
        return null;
      }

      return {
        shopId: shop.id,
        name: shop.name,
        logo: shop.media.logoImage,
        sellerId: shop.sellerId ?? shop.sellerUserId ?? order.sellerId,
      };
    },
    [shopLookup],
  );

  const loadProductById = useCallback(async (productId: string) => {
    if (!productId) return null;
    if (productCacheRef.current[productId]) {
      return productCacheRef.current[productId];
    }

    const product = await getProductById(productId);
    if (product) {
      productCacheRef.current[productId] = product;
    }

    return product ?? null;
  }, []);

  const openReviewTarget = useCallback(async (target: ReviewTarget) => {
    setReviewNotice(null);
    setReviewState({ open: true, loading: true, target, eligibility: null });

    try {
      const result = await checkReviewEligibility(target.entityType, target.entityId);
      const data = result?.data || result;
      const eligibility: ReviewEligibility = {
        canReview: data?.canReview ?? true,
        existingReviewId: data?.existingReviewId || null,
        eligibilityReason: data?.eligibilityReason || "",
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
    async (order: Order) => {
      const shopMeta = resolveShopMeta(order);

      if (!shopMeta) {
        setReviewNotice({ type: "error", message: "Shop details are unavailable for this order." });
        return;
      }

      await openReviewTarget({
        key: buildReviewKey("shop", shopMeta.shopId),
        entityType: "shop",
        entityId: shopMeta.shopId,
        shopId: shopMeta.shopId,
        sellerId: shopMeta.sellerId,
        orderId: order.orderId,
        label: shopMeta.name,
        subtitle: "Shop review",
        thumbnail: shopMeta.logo,
      });
    },
    [openReviewTarget, resolveShopMeta],
  );

  const handleReviewProduct = useCallback(
    async (order: Order, item: OrderItemType) => {
      const product = await loadProductById(item.productId);

      if (!product) {
        setReviewNotice({ type: "error", message: "Product details are unavailable for this order item." });
        return;
      }

      await openReviewTarget({
        key: buildReviewKey("product", product.id),
        entityType: "product",
        entityId: product.id,
        shopId: product.shopId,
        sellerId: product.sellerId ?? product.sellerUserId ?? order.sellerId,
        orderId: order.orderId,
        label: product.name,
        subtitle: item.title ?? product.name,
        thumbnail: product.media.thumbnail ?? item.thumbnail,
      });
    },
    [loadProductById, openReviewTarget],
  );

  const handleSubmitReview = async (data: {
    rating: number;
    title: string;
    reviewText: string;
    mediaUrls: string[];
  }) => {
    if (!reviewState.target) {
      throw new Error("Review target is unavailable.");
    }

    try {
      await createReview({
        entityType: reviewState.target.entityType,
        entityId: reviewState.target.entityId,
        shopId: reviewState.target.shopId,
        sellerId: reviewState.target.sellerId,
        orderId: reviewState.target.orderId,
        rating: data.rating,
        title: data.title,
        reviewText: data.reviewText,
        mediaUrls: data.mediaUrls,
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

  const filteredOrders = orders.filter((o) => {
    const s = String(o.status || "").toLowerCase();
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && ["pending", "confirmed", "processing", "packed"].includes(s)) ||
      (statusFilter === "in_transit" && ["pickup_requested", "shipped", "out_for_delivery"].includes(s)) ||
      (statusFilter === "delivered" && s === "delivered") ||
      (statusFilter === "cancelled" && ["cancelled", "returned", "refunded"].includes(s));

    const matchesSearch =
      !searchQuery ||
      o.orderId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.items.some((i) => (i.title ?? i.productId).toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesSearch;
  });

  const activeCount = orders.filter((o) => ["pending", "confirmed", "processing", "packed"].includes(String(o.status || "").toLowerCase())).length;
  const inTransitCount = orders.filter((o) => ["pickup_requested", "shipped", "out_for_delivery"].includes(String(o.status || "").toLowerCase())).length;
  const deliveredCount = orders.filter((o) => String(o.status || "").toLowerCase() === "delivered").length;
  const cancelledCount = orders.filter((o) => ["cancelled", "returned", "refunded"].includes(String(o.status || "").toLowerCase())).length;

  const STATUS_FILTER_OPTS: { value: StatusFilter; label: string; count: number }[] = [
    { value: "all", label: "All Orders", count: orders.length },
    { value: "active", label: "In Progress", count: activeCount },
    { value: "in_transit", label: "In Transit", count: inTransitCount },
    { value: "delivered", label: "Delivered", count: deliveredCount },
    { value: "cancelled", label: "Cancelled / Returns", count: cancelledCount },
  ];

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
            <i className="fa-solid fa-star" />
            Review History
          </Link>
        </div>

        {/* Tab Switcher */}
        <div className="mb-5 flex gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm w-fit">
          {(["orders", "bookings"] as ActiveTab[]).map((tab) => (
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
              <i className={tab === "orders" ? "fa-solid fa-box" : "fa-solid fa-calendar-check"} />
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
                <i className="fa-solid fa-search absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                <input
                  type="text"
                  placeholder="Search orders or products…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {STATUS_FILTER_OPTS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatusFilter(opt.value)}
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
                  <i className={`fa-solid fa-rotate ${isRefreshing ? "animate-spin text-primary" : "text-slate-400"}`} />
                  {isRefreshing ? "Refreshing…" : "Refresh"}
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <article key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 bg-slate-50 border-slate-200">
                      <div className="space-y-1.5">
                        <div className="h-4 w-32 rounded bg-slate-200" />
                        <div className="h-3 w-20 rounded bg-slate-200" />
                      </div>
                      <div className="h-6 w-24 rounded bg-slate-200" />
                    </div>
                    <div className="p-5 space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-lg bg-slate-200" />
                        <div className="space-y-1.5 flex-1">
                          <div className="h-4 w-1/3 rounded bg-slate-200" />
                          <div className="h-3 w-1/6 rounded bg-slate-200" />
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : filteredOrders.length > 0 ? (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <OrderCard
                    key={order.orderId}
                    order={order}
                    onCancel={handleCancelled}
                    onReviewShop={handleReviewShop}
                    onReviewProduct={handleReviewProduct}
                    resolveShopMeta={resolveShopMeta}
                    reviewedTargets={reviewedTargets}
                    reviewBusyKey={reviewBusyKey}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                  <i className="fa-solid fa-box-open text-2xl text-slate-400" />
                </div>
                <p className="text-base font-semibold text-slate-700">
                  {searchQuery || statusFilter !== "all" ? "No orders match your filters." : "No orders yet."}
                </p>
                <p className="mt-1 text-sm text-slate-500">Your product orders will appear here once placed.</p>
                <Link
                  href="/"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                >
                  <i className="fa-solid fa-bag-shopping" />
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
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <article key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5 bg-slate-50 border-slate-200">
                      <div className="space-y-1.5">
                        <div className="h-4 w-32 rounded bg-slate-200" />
                      </div>
                      <div className="h-6 w-24 rounded bg-slate-200" />
                    </div>
                    <div className="p-5 space-y-4">
                      <div className="grid gap-2.5 sm:grid-cols-3">
                        {[1, 2, 3].map((j) => (
                          <div key={j} className="h-14 rounded-xl border border-slate-200 bg-slate-50" />
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : bookings.length > 0 ? (
              bookings.map((booking) => (
                <BookingCard key={booking.bookingId} booking={booking} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
                  <i className="fa-solid fa-calendar-xmark text-2xl text-slate-400" />
                </div>
                <p className="text-base font-semibold text-slate-700">No service bookings yet.</p>
                <p className="mt-1 text-sm text-slate-500">Book a service and it will appear here for tracking.</p>
                <Link
                  href="/services"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                >
                  <i className="fa-solid fa-calendar-plus" />
                  Browse Services
                </Link>
              </div>
            )}
          </div>
        )}

        {reviewState.open && reviewState.target && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
            <button
              type="button"
              aria-label="Close review"
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={() => setReviewState({ open: false, loading: false, target: null, eligibility: null })}
            />
            <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Rate your order</p>
                  <p className="text-xs text-slate-500">Share feedback for this purchase.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewState({ open: false, loading: false, target: null, eligibility: null })}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:bg-slate-50"
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                {reviewState.target.thumbnail ? (
                  <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <Image src={reviewState.target.thumbnail} alt={reviewState.target.label} fill sizes="48px" className="object-cover" unoptimized />
                  </div>
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white">
                    <i className="fa-solid fa-star text-slate-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400">{reviewState.target.entityType} review</p>
                  <p className="line-clamp-1 text-sm font-semibold text-slate-900">{reviewState.target.label}</p>
                  {reviewState.target.orderId ? (
                    <p className="text-[11px] text-slate-500">Order #{reviewState.target.orderId.slice(0, 8).toUpperCase()}</p>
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
            </div>
          </div>
        )}
      </AccountPageShell>
    </RequireAuth>
  );
}
