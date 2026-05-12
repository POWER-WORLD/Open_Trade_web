import Link from "next/link";
import { MapPin, Route, Timer } from "lucide-react";

import type { DeliveryOrderSummary } from "@/types/delivery";
import { DeliveryStatusBadge } from "@/components/delivery/DeliveryStatusBadge";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DELIVERY_PRIORITY_TONES } from "@/constants/delivery";

interface DeliveryTaskCardProps {
  order: DeliveryOrderSummary;
}

export function DeliveryTaskCard({ order }: DeliveryTaskCardProps) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Order {order.orderId}</p>
          <h3 className="mt-2 text-lg font-semibold text-slate-100">{order.buyerName}</h3>
        </div>
        <DeliveryStatusBadge status={order.status} />
      </div>

      <div className="grid gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          <span>{order.deliveryAddress.line1}</span>
        </div>
        <div className="flex items-center gap-2">
          <Route className="h-4 w-4" />
          <span>{order.pickupLocation?.label ?? "Pickup hub"}</span>
        </div>
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4" />
          <span>
            {order.distanceKm ?? 0} km - {order.etaMinutes ?? 0} mins ETA
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <span>Payment: {order.paymentType.toUpperCase()}</span>
        <span>COD: {order.codAmount.toFixed(2)}</span>
        <Badge tone={DELIVERY_PRIORITY_TONES[order.priority]}>Priority {order.priority}</Badge>
      </div>

      <Link
        href={`/delivery/order/${order.orderId}`}
        className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--color-border)] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-[color:var(--color-ops-800)]"
      >
        View task details
      </Link>
    </Card>
  );
}
