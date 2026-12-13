"use client";

import { useCallback, useEffect, useState } from "react";

import { AppIcon } from "@/components/ui/AppIcon";
import { Modal } from "@/components/ui/Modal";
import { CompletionOtpHighlight } from "@/components/notifications/CompletionOtpHighlight";
import { buyerApi } from "@/services/api";
import type { BuyerOrder, BuyerOrderEvent, BuyerOrderTracking } from "@/types/account";
import { formatMoney } from "@/utils/formatters";

export const ORDER_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string; description: string }> = {
  pending:          { label: "Order Placed",      color: "text-amber-700",   bg: "bg-amber-50 border-amber-200",     icon: "fa-solid fa-clock",              description: "Your order has been received and is waiting for seller confirmation." },
  confirmed:        { label: "Confirmed",         color: "text-blue-700",    bg: "bg-blue-50 border-blue-200",       icon: "fa-solid fa-circle-check",       description: "Seller has confirmed your order." },
  processing:       { label: "Processing",        color: "text-amber-800",   bg: "bg-amber-50 border-amber-200",     icon: "fa-solid fa-gears",              description: "Items are being picked and prepared in the warehouse." },
  packed:           { label: "Packed",            color: "text-amber-700",   bg: "bg-amber-50 border-amber-200",     icon: "fa-solid fa-box",                description: "Your package is packed and ready for carrier pickup." },
  pickup_requested: { label: "Pickup Requested",  color: "text-cyan-700",    bg: "bg-cyan-50 border-cyan-200",       icon: "fa-solid fa-dolly",              description: "Courier partner has been assigned for pickup." },
  shipped:          { label: "Shipped",           color: "text-orange-700",  bg: "bg-orange-50 border-orange-200",   icon: "fa-solid fa-truck-fast",         description: "Package has been dispatched and is on the way." },
  in_transit:       { label: "In Transit",        color: "text-indigo-700",  bg: "bg-indigo-50 border-indigo-200",   icon: "fa-solid fa-route",              description: "Package is moving through carrier transit hubs." },
  out_for_delivery: { label: "Out for Delivery",  color: "text-sky-700",     bg: "bg-sky-50 border-sky-200",         icon: "fa-solid fa-truck-ramp-box",     description: "Delivery agent is on the way to your address." },
  delivered:        { label: "Delivered",         color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", icon: "fa-solid fa-box-open",          description: "Package has been safely delivered to your address." },
  cancelled:        { label: "Cancelled",         color: "text-rose-700",    bg: "bg-rose-50 border-rose-200",       icon: "fa-solid fa-xmark-circle",       description: "This order was cancelled." },
  returned:         { label: "Returned",          color: "text-orange-700",  bg: "bg-orange-50 border-orange-200",   icon: "fa-solid fa-rotate-left",        description: "Package has been returned to the seller." },
  refunded:         { label: "Refunded",          color: "text-slate-700",   bg: "bg-slate-100 border-slate-200",    icon: "fa-solid fa-receipt",            description: "Payment has been refunded to your original payment method." },
};

function formatDateTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function TrackOrderModal({
  order,
  onClose,
  onOpenInvoice,
}: {
  order: BuyerOrder;
  onClose: () => void;
  onOpenInvoice?: (order: BuyerOrder) => void;
}) {
  const [tracking, setTracking] = useState<BuyerOrderTracking | null>(null);
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTracking = useCallback(async (signal?: AbortSignal) => {
    setIsRefreshing(true);
    try {
      const res = await buyerApi.getOrderTracking(order.order_id, signal ? { signal } : undefined);
      if (!signal?.aborted && res?.data) {
        setTracking(res.data);
      }
    } catch {
      // Fall back to local order event timeline
    } finally {
      if (!signal?.aborted) {
        setIsRefreshing(false);
      }
    }
  }, [order.order_id]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchTracking(controller.signal);
    return () => controller.abort();
  }, [fetchTracking]);

  const publicOrderNumber =
    tracking?.order_number ||
    order.order_number ||
    `OT-${new Date(order.order_created_at).getFullYear()}-${order.order_id.slice(0, 8).toUpperCase()}`;

  const currentStatus = String(tracking?.order_status || order.order_status).toLowerCase();
  const statusCfg = ORDER_STATUS_CONFIG[currentStatus] ?? ORDER_STATUS_CONFIG.pending;
  const isCancelled = ["cancelled", "returned", "refunded"].includes(currentStatus);
  const isTerminal = isCancelled || currentStatus === "delivered";
  const activeDeliveryOtp = !isTerminal ? tracking?.delivery_otp || order.delivery_otp || null : null;
  const activeDeliveryOtpExpiresAt =
    tracking?.delivery_otp_expires_at || order.delivery_otp_expires_at || undefined;
  const activeDeliveryAgentName =
    tracking?.delivery_agent_name || order.delivery_agent_name || undefined;

  const copyToClipboard = () => {
    void navigator.clipboard.writeText(publicOrderNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const milestones = tracking?.milestones || [
    { key: "pending", label: "Order Placed", is_completed: true, is_current: currentStatus === "pending" },
    { key: "confirmed", label: "Confirmed", is_completed: ["confirmed", "processing", "packed", "pickup_requested", "shipped", "in_transit", "out_for_delivery", "delivered"].includes(currentStatus), is_current: currentStatus === "confirmed" },
    { key: "processing", label: "Processing", is_completed: ["processing", "packed", "pickup_requested", "shipped", "in_transit", "out_for_delivery", "delivered"].includes(currentStatus), is_current: currentStatus === "processing" },
    { key: "packed", label: "Packed", is_completed: ["packed", "pickup_requested", "shipped", "in_transit", "out_for_delivery", "delivered"].includes(currentStatus), is_current: currentStatus === "packed" },
    { key: "pickup_requested", label: "Ready for Pickup", is_completed: ["pickup_requested", "shipped", "in_transit", "out_for_delivery", "delivered"].includes(currentStatus), is_current: currentStatus === "pickup_requested" },
    { key: "shipped", label: "Shipped", is_completed: ["shipped", "in_transit", "out_for_delivery", "delivered"].includes(currentStatus), is_current: currentStatus === "shipped" },
    { key: "in_transit", label: "In Transit", is_completed: ["in_transit", "out_for_delivery", "delivered"].includes(currentStatus), is_current: currentStatus === "in_transit" },
    { key: "out_for_delivery", label: "Out for Delivery", is_completed: ["out_for_delivery", "delivered"].includes(currentStatus), is_current: currentStatus === "out_for_delivery" },
    { key: "delivered", label: "Delivered", is_completed: currentStatus === "delivered", is_current: currentStatus === "delivered" },
  ];

  const events = tracking?.events || order.order_events || [
    {
      event_id: "evt_init",
      order_id: order.order_id,
      status: currentStatus,
      new_status: currentStatus,
      actor_type: "customer",
      message: statusCfg.description,
      created_at: order.order_created_at,
    },
  ];

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`Track Order ${publicOrderNumber}`}
      description={`Placed on ${formatDateTime(order.order_created_at)}`}
      maxWidthClass="max-w-2xl"
      bodyClassName="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1"
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <AppIcon name="circle-check" className="text-emerald-500 text-[10px]" aria-hidden="true" />
            Live tracking active
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            Close
          </button>
        </div>
      }
    >
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
            {publicOrderNumber}
          </span>
          <button
            type="button"
            onClick={copyToClipboard}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 transition"
            aria-label="Copy order number"
            title="Copy Order ID"
          >
            <AppIcon name={`fa-solid ${copied ? "fa-check text-emerald-500" : "fa-copy"}`} aria-hidden="true" />
            <span>{copied ? "Copied" : "Copy ID"}</span>
          </button>
        </div>
        <div className="flex items-center gap-2">
          {onOpenInvoice && (
            <button
              type="button"
              onClick={() => onOpenInvoice(order)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
              title="View Tax Invoice"
            >
              <AppIcon name="file-invoice" className="text-slate-500" aria-hidden="true" />
              <span>Invoice</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void fetchTracking()}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition disabled:opacity-50"
            title="Refresh tracking status"
          >
            <AppIcon name={`fa-solid fa-rotate ${isRefreshing ? "animate-spin text-primary" : "text-slate-400"}`} aria-hidden="true" />
            <span>{isRefreshing ? "Refreshing…" : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* Status Hero Card */}
      <div className={`rounded-2xl border p-5 ${statusCfg.bg}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${statusCfg.color} bg-white shadow-sm border`}>
              <AppIcon name={`${statusCfg.icon} text-xs`} aria-hidden="true" />
              {statusCfg.label}
            </span>
            <h4 className="mt-3 text-lg font-bold text-slate-900">
              {statusCfg.description}
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Last updated: {formatDateTime(order.order_updated_at || order.order_created_at)}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total</span>
            <p className="text-base font-extrabold text-slate-900">
              {formatMoney(order.order_total_amount, order.order_items[0]?.order_item_currency ?? "INR")}
            </p>
          </div>
        </div>
      </div>

      {/* Active Delivery Completion OTP Banner */}
      {activeDeliveryOtp && (
        <CompletionOtpHighlight
          otpCode={activeDeliveryOtp}
          otpKind="delivery_otp"
          orderNumber={publicOrderNumber}
          orderId={order.order_id}
          agentName={activeDeliveryAgentName}
          expiresAt={activeDeliveryOtpExpiresAt}
          compact
        />
      )}

      {/* Stepper Progress */}
      {!isCancelled && (
        <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
            Fulfillment Milestones
          </h5>
          <div className="relative">
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2.5">
              {milestones.map((ms: { key?: string; label: string; is_completed?: boolean; is_current?: boolean }, idx: number) => {
                const isDone = ms.is_completed;
                const isCur = ms.is_current;
                return (
                  <div key={ms.key || idx} className="flex flex-col items-center text-center">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all shadow-sm ${
                        isCur
                          ? "bg-primary text-white ring-4 ring-primary/20 scale-110"
                          : isDone
                          ? "bg-emerald-500 text-white"
                          : "bg-white text-slate-400 border border-slate-200"
                      }`}
                    >
                      {isDone && !isCur ? (
                        <AppIcon name="check" className="text-[10px]" aria-hidden="true" />
                      ) : (
                        <span>{idx + 1}</span>
                      )}
                    </div>
                    <span className={`mt-2 text-[10px] font-semibold leading-tight line-clamp-2 ${isCur ? "text-primary font-bold" : isDone ? "text-slate-800" : "text-slate-500"}`}>
                      {ms.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Detailed Audit Event Timeline */}
      <div>
        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
          <AppIcon name="timeline" className="text-slate-400" aria-hidden="true" />
          Status &amp; Activity Log
        </h5>
        <div className="space-y-3 relative pl-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
          {events.map((evt: BuyerOrderEvent, idx: number) => {
                const statusKey = (evt.status || evt.new_status || "pending") as keyof typeof ORDER_STATUS_CONFIG;
                const evtCfg = ORDER_STATUS_CONFIG[statusKey] ?? ORDER_STATUS_CONFIG.pending;
                const isLatest = idx === events.length - 1;
                const actorLabel =
                  evt.actor_type === "seller"
                    ? "Merchant"
                    : evt.actor_type === "buyer"
                    ? "Customer"
                    : evt.actor_type === "delivery"
                    ? "Delivery Partner"
                    : "System";

                return (
                  <div key={evt.event_id || idx} className="relative flex items-start gap-3">
                    <span
                      className={`absolute -left-6 mt-1 flex h-3 w-3 items-center justify-center rounded-full ring-4 ring-white ${
                        isLatest ? "bg-primary ring-primary/20" : "bg-emerald-500"
                      }`}
                    />
                    <div className="flex-1 rounded-xl border border-slate-100 bg-white p-3.5 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${evtCfg.bg} ${evtCfg.color}`}>
                            {evtCfg.label}
                          </span>
                          <span className="text-[10px] font-medium text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">
                            {actorLabel}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          {formatDateTime(evt.created_at || evt.timestamp || "")}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-700 leading-relaxed font-medium">
                        {evt.message || evtCfg.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shipping Address & Summary Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                <AppIcon name="location-dot" className="mr-1" />
                Delivery Destination
              </span>
              <p className="text-xs font-semibold text-slate-900">
                {order.order_shipping_address?.address_recipient_name || "Recipient"}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {[
                  order.order_shipping_address?.address_line_1,
                  order.order_shipping_address?.address_city,
                  order.order_shipping_address?.address_state,
                  order.order_shipping_address?.address_pin_code,
                ].filter(Boolean).join(", ")}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Phone: {order.order_shipping_address?.address_phone_number || "N/A"}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                <AppIcon name="box" className="mr-1" />
                Items in Package ({order.order_items.length})
              </span>
              <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                {order.order_items.map((i) => (
                  <div key={i.order_item_id} className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 truncate max-w-[150px]">
                      {i.order_item_name ?? i.product_id}
                    </span>
                    <span className="font-semibold text-slate-900">
                      ×{i.order_item_quantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
    </Modal>
  );
}
