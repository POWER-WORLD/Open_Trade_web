import Link from "next/link";

import type { ServiceBookingDetail } from "@/types/serviceExecution";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/constants/routes";
import { formatShortDate } from "@/lib/utils";

interface ServiceHistoryTableProps {
  bookings: ServiceBookingDetail[];
}

function ServiceHistoryCard({ booking }: { booking: ServiceBookingDetail }) {
  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{booking.bookingId}</p>
          <h3 className="mt-2 text-base font-semibold text-slate-100">{booking.serviceName}</h3>
        </div>
        <ServiceStatusBadge status={booking.status} />
      </div>
      <div className="grid gap-2 text-xs text-slate-400 sm:grid-cols-2">
        <div>
          <p className="uppercase tracking-[0.2em]">Category</p>
          <p className="mt-1 text-slate-100">{booking.category.name}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Updated</p>
          <p className="mt-1 text-slate-100">{formatShortDate(booking.updatedAt)}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Duration</p>
          <p className="mt-1 text-slate-100">{booking.workSession.totalDurationMinutes} min</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Rating</p>
          <p className="mt-1 text-slate-100">{booking.rating?.toFixed(1) ?? "--"}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
        <Badge tone="info">Priority {booking.priority}</Badge>
        <Link href={ROUTES.executor.booking(booking.bookingId)} className="text-[color:var(--color-brand)]">
          Open booking
        </Link>
      </div>
    </Card>
  );
}

export function ServiceHistoryTable({ bookings }: ServiceHistoryTableProps) {
  if (bookings.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:hidden">
        {bookings.map((booking) => (
          <ServiceHistoryCard key={booking.bookingId} booking={booking} />
        ))}
      </div>

      <Card className="hidden overflow-hidden p-0 lg:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[color:var(--color-border)] text-left text-sm">
            <thead className="bg-[color:var(--color-ops-800)]/60 text-xs uppercase tracking-[0.2em] text-slate-400">
              <tr>
                <th className="px-5 py-4">Service</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Duration</th>
                <th className="px-5 py-4">Rating</th>
                <th className="px-5 py-4">Updated</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--color-border)]">
              {bookings.map((booking) => (
                <tr key={booking.bookingId} className="bg-[color:var(--color-card)]/60">
                  <td className="px-5 py-4">
                    <div className="space-y-1">
                      <Link href={ROUTES.executor.booking(booking.bookingId)} className="font-semibold text-slate-100 hover:text-[color:var(--color-brand)]">
                        {booking.bookingId}
                      </Link>
                      <p className="text-xs text-slate-400">{booking.serviceName}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-300">{booking.category.name}</td>
                  <td className="px-5 py-4 text-slate-300">{booking.workSession.totalDurationMinutes} min</td>
                  <td className="px-5 py-4 text-slate-300">{booking.rating?.toFixed(1) ?? "--"}</td>
                  <td className="px-5 py-4 text-slate-300">{formatShortDate(booking.updatedAt)}</td>
                  <td className="px-5 py-4">
                    <ServiceStatusBadge status={booking.status} />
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