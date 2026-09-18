"use client";

import { useEffect } from "react";

import { CODSummaryCard } from "@/components/delivery/CODSummaryCard";
import { DeliveryActionPanel } from "@/components/delivery/DeliveryActionPanel";
import { DeliveryProofUploader } from "@/components/delivery/DeliveryProofUploader";
import { DeliveryStatusBadge } from "@/components/delivery/DeliveryStatusBadge";
import { DeliveryTrackingPanel } from "@/components/delivery/DeliveryTrackingPanel";
import { DeliveryTimelineCard } from "@/components/delivery/DeliveryTimelineCard";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliveryStore } from "@/store/deliveryStore";

function formatAddress(address: {
  address_line_1?: string;
  address_line_2?: string;
  address_city?: string;
  address_state?: string;
  address_pin_code?: string;
  address_country?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}) {
  const parts = [
    address.address_line_1 || address.line1,
    address.address_line_2 || address.line2,
    address.address_city || address.city,
    address.address_state || address.state,
    address.address_pin_code || address.postalCode,
    address.address_country || address.country,
  ];
  return parts.filter(Boolean).join(", ");
}

export default function DeliveryOrderDetailPage({ params }: { params: { id: string } }) {
  const { token, ready } = useDeliverySession();
  const { activeOrder, fetchOrder, updateLocation, updateStatus, uploadProof, status } = useDeliveryStore();

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    void fetchOrder(token, params.id);
  }, [fetchOrder, params.id, ready, token]);

  if (!activeOrder || activeOrder.orderId !== params.id) {
    return (
      <EmptyState
        title="Loading delivery"
        description="Fetching the latest delivery data from dispatch."
      />
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Delivery Task" description="Manage the full delivery workflow from pickup to proof." />

      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Order {activeOrder.orderId}</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-100">{activeOrder.buyerName}</h2>
          </div>
          <DeliveryStatusBadge status={activeOrder.status} />
        </div>
        <p className="text-xs text-slate-400">Delivery address: {formatAddress(activeOrder.deliveryAddress)}</p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <DeliveryTimelineCard steps={activeOrder.timeline} />

          <Card className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">Order information</h3>
            <div className="grid gap-3 text-xs text-slate-400 sm:grid-cols-2">
              <div>
                <p className="uppercase tracking-[0.2em]">Buyer</p>
                <p className="mt-1 text-slate-100">{activeOrder.buyerName}</p>
                <p>{activeOrder.buyerPhone ?? "Phone on file"}</p>
              </div>
              <div>
                <p className="uppercase tracking-[0.2em]">Seller</p>
                <p className="mt-1 text-slate-100">{activeOrder.sellerName ?? activeOrder.sellerId ?? "Seller"}</p>
                <p>{activeOrder.sellerPhone ?? "Contact via dispatch"}</p>
              </div>
              <div>
                <p className="uppercase tracking-[0.2em]">Pickup location</p>
                <p className="mt-1 text-slate-100">{activeOrder.pickupLocation?.label ?? "Warehouse"}</p>
                <p>{activeOrder.pickupLocation?.address ?? "Assigned by dispatch"}</p>
              </div>
              <div>
                <p className="uppercase tracking-[0.2em]">Payment</p>
                <p className="mt-1 text-slate-100">{activeOrder.paymentType.toUpperCase()}</p>
                <p>COD {activeOrder.codAmount.toFixed(2)}</p>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">Product summary</h3>
            <div className="space-y-2 text-xs text-slate-400">
              {activeOrder.items.map((item) => (
                <div key={item.productId} className="flex items-center justify-between">
                  <span>
                    {item.name} x{item.quantity}
                  </span>
                  <span className="text-slate-100">{item.totalPrice.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </Card>

          <DeliveryProofUploader
            proof={activeOrder.proof}
            onSubmit={(payload) => token && uploadProof(token, activeOrder.orderId, payload)}
            busy={status === "loading"}
          />
        </div>

        <div className="space-y-4">
          {activeOrder.paymentType === "cod" ? <CODSummaryCard summary={activeOrder.codSummary} /> : null}
          <DeliveryTrackingPanel
            busy={status === "loading"}
            onSendLocation={(coords) =>
              token &&
              updateLocation(token, {
                orderId: activeOrder.orderId,
                latitude: coords.latitude,
                longitude: coords.longitude,
                accuracy: coords.accuracy
              })
            }
          />
          <DeliveryActionPanel
            order={activeOrder}
            onAction={(statusValue, payload) => token && updateStatus(token, activeOrder.orderId, { status: statusValue, ...payload })}
            busy={status === "loading"}
            sticky
          />
          <Card className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-100">Notes</h3>
            <p className="text-xs text-slate-400">{activeOrder.notes ?? "No notes from dispatch."}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
