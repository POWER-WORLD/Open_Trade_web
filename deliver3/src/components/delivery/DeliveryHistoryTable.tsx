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
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 font-mono">{order.order_id}</p>
          <h3 className="mt-1 text-base font-bold text-slate-900">{order.buyerName}</h3>
        </div>
        <DeliveryStatusBadge status={order.status} />
      </div>
      <div className="grid gap-2 text-xs font-medium text-slate-600 sm:grid-cols-2">
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Route</p>
          <p className="mt-0.5 text-slate-900 font-semibold">{order.pickupLocation?.label ?? "Dispatch hub"}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Updated</p>
          <p className="mt-0.5 text-slate-900 font-semibold">{formatShortDate(order.updatedAt)}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Payment</p>
          <p className="mt-0.5 text-slate-900 font-semibold">{order.paymentType.toUpperCase()}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">COD</p>
          <p className="mt-0.5 text-slate-900 font-semibold">₹{order.codAmount.toFixed(2)}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs font-bold text-slate-700 pt-2 border-t border-slate-200">
        <Badge tone="info">Priority {order.priority}</Badge>
        <Link href={ROUTES.delivery.order(order.order_id)} className="text-slate-900 hover:underline">
          Open Delivery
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
          <DeliveryHistoryCard key={order.order_id} order={order} />
        ))}
      </div>

      <Card className="hidden overflow-hidden p-0 lg:block border border-slate-200 bg-white rounded-3xl shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase tracking-[0.2em] text-slate-700">
              <tr>
                <th className="px-5 py-4">Delivery</th>
                <th className="px-5 py-4">Route</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">COD</th>
                <th className="px-5 py-4">Updated</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {orders.map((order) => (
                <tr key={order.order_id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="space-y-0.5">
                      <Link href={ROUTES.delivery.order(order.order_id)} className="font-bold text-slate-900 hover:underline font-mono">
                        {order.order_id}
                      </Link>
                      <p className="text-xs font-medium text-slate-600">{order.buyerName}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{order.pickupLocation?.label ?? "Dispatch hub"}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{order.paymentType.toUpperCase()}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">₹{order.codAmount.toFixed(2)}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{formatShortDate(order.updatedAt)}</td>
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