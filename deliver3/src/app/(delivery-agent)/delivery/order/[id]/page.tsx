"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useShallow } from "zustand/react/shallow";

import { CODSummaryCard } from "@/components/delivery/CODSummaryCard";
import { DeliveryActionPanel } from "@/components/delivery/DeliveryActionPanel";
import { DeliveryProofUploader } from "@/components/delivery/DeliveryProofUploader";
import { DeliveryStatusBadge } from "@/components/delivery/DeliveryStatusBadge";
import { DeliveryTrackingPanel } from "@/components/delivery/DeliveryTrackingPanel";
import { DeliveryTimelineCard } from "@/components/delivery/DeliveryTimelineCard";
import { TaskStageStepper } from "@/components/workforce/TaskStageStepper";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { DELIVERY_PRIMARY_STAGES } from "@/constants/delivery";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useDeliveryStore } from "@/store/deliveryStore";

function formatAddress(address: {
  address_line_1?: string;
  address_line_2?: string;
  address_city?: string;
  address_state?: string;
  address_pin_code?: string;
  address_country?: string;
}) {
  const parts = [
    address.address_line_1,
    address.address_line_2,
    address.address_city,
    address.address_state,
    address.address_pin_code,
    address.address_country,
  ];
  return parts.filter(Boolean).join(", ");
}

export default function DeliveryOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const orderId = params?.id ?? "";
  const { token, ready } = useDeliverySession();
  const {
    activeOrder,
    fetchOrder,
    updateLocation,
    updateStatus,
    requestCompletionOtp,
    completeWithOtp,
    uploadProof,
    status,
    actionBusy,
    otpBusy,
    error,
    otpError,
  } = useDeliveryStore(
    useShallow((state) => ({
      activeOrder: state.activeOrder,
      fetchOrder: state.fetchOrder,
      updateLocation: state.updateLocation,
      updateStatus: state.updateStatus,
      requestCompletionOtp: state.requestCompletionOtp,
      completeWithOtp: state.completeWithOtp,
      uploadProof: state.uploadProof,
      status: state.status,
      actionBusy: state.actionBusy,
      otpBusy: state.otpBusy,
      error: state.error,
      otpError: state.otpError,
    }))
  );

  useEffect(() => {
    if (!ready || !token || !orderId) {
      return;
    }
    const controller = new AbortController();
    void fetchOrder(token, orderId, { signal: controller.signal });
    return () => controller.abort();
  }, [fetchOrder, orderId, ready, token]);

  if (!activeOrder || activeOrder.order_id !== orderId) {
    if (status === "error") {
      return (
        <EmptyState
          title="Unable to load delivery"
          description={error ?? "We could not find or fetch this delivery assignment."}
          action={
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => router.push("/delivery/orders")}>
                Back to orders
              </Button>
              <Button onClick={() => token && orderId && void fetchOrder(token, orderId, { force: true })}>
                Retry
              </Button>
            </div>
          }
        />
      );
    }

    if (status === "ready") {
      return (
        <EmptyState
          title="Delivery not found"
          description="This order may have been reassigned or does not exist."
          action={<Button onClick={() => router.push("/delivery/orders")}>Back to orders</Button>}
        />
      );
    }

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

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
          {error}
        </div>
      ) : null}

      <Card className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500 font-mono">Order {activeOrder.order_id}</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">{activeOrder.buyerName}</h2>
          </div>
          <DeliveryStatusBadge status={activeOrder.status} />
        </div>
        <p className="text-xs text-slate-600">Delivery address: {formatAddress(activeOrder.deliveryAddress)}</p>
      </Card>

      <TaskStageStepper
        title="Delivery Lifecycle"
        stages={DELIVERY_PRIMARY_STAGES}
        currentStatus={activeOrder.status}
        timeline={activeOrder.timeline}
      />

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <DeliveryTimelineCard steps={activeOrder.timeline} />

          <Card className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Order information</h3>
            <div className="grid gap-3 text-xs text-slate-500 sm:grid-cols-2">
              <div>
                <p className="uppercase tracking-[0.2em]">Buyer</p>
                <p className="mt-1 font-semibold text-slate-900">{activeOrder.buyerName}</p>
                <p>{activeOrder.buyerPhone ?? "Phone on file"}</p>
              </div>
              <div>
                <p className="uppercase tracking-[0.2em]">Seller</p>
                <p className="mt-1 font-semibold text-slate-900">{activeOrder.sellerName ?? activeOrder.seller_id ?? "Seller"}</p>
                <p>{activeOrder.sellerPhone ?? "Contact via dispatch"}</p>
              </div>
              <div>
                <p className="uppercase tracking-[0.2em]">Pickup location</p>
                <p className="mt-1 font-semibold text-slate-900">{activeOrder.pickupLocation?.label ?? "Warehouse"}</p>
                <p>{activeOrder.pickupLocation?.address ?? "Assigned by dispatch"}</p>
              </div>
              <div>
                <p className="uppercase tracking-[0.2em]">Payment</p>
                <p className="mt-1 font-semibold text-slate-900">{activeOrder.paymentType.toUpperCase()}</p>
                <p>COD {activeOrder.codAmount.toFixed(2)}</p>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Product summary</h3>
            <div className="space-y-2 text-xs text-slate-600">
              {activeOrder.items.map((item) => (
                <div key={item.product_id} className="flex items-center justify-between">
                  <span>
                    {item.name} x{item.quantity}
                  </span>
                  <span className="font-semibold text-slate-900">{item.totalPrice.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </Card>

          <DeliveryProofUploader
            proof={activeOrder.proof}
            onSubmit={(payload) => token && void uploadProof(token, activeOrder.order_id, payload)}
            busy={status === "loading" || actionBusy}
          />
        </div>

        <div className="space-y-4">
          {activeOrder.paymentType === "cod" ? <CODSummaryCard summary={activeOrder.codSummary} /> : null}
          <DeliveryTrackingPanel
            busy={status === "loading" || actionBusy}
            onSendLocation={(coords) =>
              token &&
              void updateLocation(token, {
                order_id: activeOrder.order_id,
                latitude: coords.latitude,
                longitude: coords.longitude,
                accuracy: coords.accuracy
              })
            }
          />
          <DeliveryActionPanel
            order={activeOrder}
            onAction={(statusValue, payload) =>
              token && void updateStatus(token, activeOrder.order_id, { status: statusValue, ...payload })
            }
            onRequestOtp={() =>
              token ? requestCompletionOtp(token, activeOrder.order_id) : Promise.reject(new Error("Authentication required"))
            }
            onCompleteWithOtp={(payload) =>
              token
                ? completeWithOtp(token, activeOrder.order_id, {
                    ...payload,
                    photoUrl: activeOrder.proof.delivery_proof_image_url ?? activeOrder.proof.photoUrl ?? undefined,
                  })
                : Promise.reject(new Error("Authentication required"))
            }
            actionBusy={actionBusy}
            otpBusy={otpBusy}
            otpError={otpError}
            sticky
          />
          <Card className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Notes</h3>
            <p className="text-xs text-slate-600">{activeOrder.notes ?? "No notes from dispatch."}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
