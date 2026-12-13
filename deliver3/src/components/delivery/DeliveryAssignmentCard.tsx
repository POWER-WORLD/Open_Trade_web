import Link from "next/link";
import { MapPin, Route, Timer, Truck } from "lucide-react";

import type { DeliveryOrderSummary } from "@/types/delivery";
import { DeliveryStatusBadge } from "@/components/delivery/DeliveryStatusBadge";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DELIVERY_PRIORITY_TONES } from "@/constants/delivery";
import { ROUTES } from "@/constants/routes";

interface DeliveryAssignmentCardProps {
  order: DeliveryOrderSummary;
}

export function DeliveryAssignmentCard({ order }: DeliveryAssignmentCardProps) {
  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 font-mono">Delivery {order.order_id}</p>
          <h3 className="mt-2 text-lg font-bold text-slate-900">{order.buyerName}</h3>
        </div>
        <DeliveryStatusBadge status={order.status} />
      </div>

      <div className="grid gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-slate-900" />
          <span>{order.deliveryAddress.address_line_1}</span>
        </div>
        <div className="flex items-center gap-2">
          <Route className="h-4 w-4 text-slate-900" />
          <span>{order.pickupLocation?.label ?? "Pickup hub"}</span>
        </div>
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-slate-900" />
          <span>
            {order.distanceKm ?? 0} km - {order.etaMinutes ?? 0} mins ETA
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-slate-900" />
          <span>{order.deliveryAddress.address_city}, {order.deliveryAddress.address_state}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-700 pt-2 border-t border-slate-200">
        <span>Payment: {order.paymentType.toUpperCase()}</span>
        <span>COD: {order.codAmount.toFixed(2)}</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {order.otpStatus?.verified ? (
            <Badge tone="success">OTP Verified</Badge>
          ) : order.otpStatus?.dispatched ? (
            <Badge tone="warning">OTP Sent</Badge>
          ) : null}
          <Badge tone={DELIVERY_PRIORITY_TONES[order.priority]}>Priority {order.priority}</Badge>
        </div>
      </div>

      <Link
        href={ROUTES.delivery.order(order.order_id)}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-black"
      >
        Open delivery
      </Link>
    </Card>
  );
}