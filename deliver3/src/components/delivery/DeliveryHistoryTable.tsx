import Link from "next/link";

import type { DeliveryOrderSummary } from "@/types/delivery";
import { DeliveryStatusBadge } from "@/components/delivery/DeliveryStatusBadge";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/constants/routes";
import { formatShortDate } from "@/lib/utils";

interface DeliveryHistoryTableProps {
  orders: DeliveryOrderSummary[];
}

function DeliveryHistoryCard({ order }: { order: DeliveryOrderSummary }) {
  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{order.orderId}</p>
          <h3 className="mt-2 text-base font-semibold text-slate-100">{order.buyerName}</h3>
        </div>
        <DeliveryStatusBadge status={order.status} />
      </div>
      <div className="grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
        <div>
          <p className="uppercase tracking-[0.2em]">Route</p>
          <p className="mt-1 text-slate-100">{order.pickupLocation?.label ?? "Dispatch hub"}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Updated</p>
          <p className="mt-1 text-slate-100">{formatShortDate(order.updatedAt)}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Payment</p>
          <p className="mt-1 text-slate-100">{order.paymentType.toUpperCase()}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">COD</p>
          <p className="mt-1 text-slate-100">{order.codAmount.toFixed(2)}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
        <Badge tone="info">Priority {order.priority}</Badge>
        <Link href={ROUTES.delivery.order(order.orderId)} className="text-[color:var(--color-brand)]">
          Open delivery
        </Link>
      </div>
    </Card>
  );
}

export function DeliveryHistoryTable({ orders }: DeliveryHistoryTableProps) {
  if (orders.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:hidden">
        {orders.map((order) => (
          <DeliveryHistoryCard key={order.orderId} order={order} />
        ))}
      </div>

      <Card className="hidden overflow-hidden p-0 lg:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[color:var(--color-border)] text-left text-sm">
            <thead className="bg-[color:var(--color-ops-800)]/60 text-xs uppercase tracking-[0.2em] text-slate-400">
              <tr>
                <th className="px-5 py-4">Delivery</th>
                <th className="px-5 py-4">Route</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">COD</th>
                <th className="px-5 py-4">Updated</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--color-border)]">
              {orders.map((order) => (
                <tr key={order.orderId} className="bg-[color:var(--color-card)]/60">
                  <td className="px-5 py-4">
                    <div className="space-y-1">
                      <Link href={ROUTES.delivery.order(order.orderId)} className="font-semibold text-slate-100 hover:text-[color:var(--color-brand)]">
                        {order.orderId}
                      </Link>
                      <p className="text-xs text-slate-400">{order.buyerName}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-300">{order.pickupLocation?.label ?? "Dispatch hub"}</td>
                  <td className="px-5 py-4 text-slate-300">{order.paymentType.toUpperCase()}</td>
                  <td className="px-5 py-4 text-slate-300">{order.codAmount.toFixed(2)}</td>
                  <td className="px-5 py-4 text-slate-300">{formatShortDate(order.updatedAt)}</td>
                  <td className="px-5 py-4">
                    <DeliveryStatusBadge status={order.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}