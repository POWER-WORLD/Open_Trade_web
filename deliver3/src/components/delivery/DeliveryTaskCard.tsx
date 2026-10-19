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
    <Card className="flex flex-col gap-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 font-mono">Order {order.order_id}</p>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{order.buyerName}</h3>
        </div>
        <DeliveryStatusBadge status={order.status} />
      </div>

      <div className="grid gap-2 text-xs font-medium text-slate-600">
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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-700 pt-2 border-t border-slate-200">
        <span>Payment: {order.paymentType.toUpperCase()}</span>
        <span>COD: ₹{order.codAmount.toFixed(2)}</span>
        <Badge tone={DELIVERY_PRIORITY_TONES[order.priority]}>Priority {order.priority}</Badge>
      </div>

      <Link
        href={`/delivery/order/${order.order_id}`}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white transition hover:bg-black"
      >
        View Task Details
      </Link>
    </Card>
  );
}
