import { Activity } from "lucide-react";

import type { DeliveryOrderSummary } from "@/types/delivery";
import { Card } from "@/components/ui/Card";

export function DeliveryProgressWidget({ order }: { order: DeliveryOrderSummary | null }) {
  if (!order) {
    return null;
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Active delivery</p>
          <p className="mt-2 text-sm font-bold text-slate-900">Order {order.order_id}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-slate-900">
          <Activity className="h-4 w-4" />
        </div>
      </div>
      <p className="text-xs text-slate-600">{order.deliveryAddress.address_line_1}</p>
      <div className="text-xs font-medium text-slate-600">
        {order.distanceKm ?? 0} km - ETA {order.etaMinutes ?? 0} mins
      </div>
    </Card>
  );
}
