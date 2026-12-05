import Link from "next/link";

import type { ServiceBookingDetail } from "@/types/serviceExecution";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/constants/routes";
import { formatTaxonomyList } from "@/lib/taxonomy";
import { formatShortDate } from "@/lib/utils";

interface ServiceHistoryTableProps {
  bookings: ServiceBookingDetail[];
}

function ServiceHistoryCard({ booking }: { booking: ServiceBookingDetail }) {
  return (
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 font-mono">{booking.bookingId}</p>
          <h3 className="mt-1 text-base font-bold text-slate-900">{booking.serviceName}</h3>
        </div>
        <ServiceStatusBadge status={booking.status} />
      </div>
      <div className="grid gap-2 text-xs font-medium text-slate-600 sm:grid-cols-2">
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Categories</p>
          <p className="mt-0.5 text-slate-900 font-semibold">{formatTaxonomyList(booking.categories, "Service")}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Updated</p>
          <p className="mt-0.5 text-slate-900 font-semibold">{formatShortDate(booking.updatedAt)}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Duration</p>
          <p className="mt-0.5 text-slate-900 font-semibold">{booking.workSession?.totalDurationMinutes ?? 0} min</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Rating</p>
          <p className="mt-0.5 text-slate-900 font-semibold">{booking.rating?.toFixed(1) ?? "--"}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 text-xs font-bold text-slate-700 pt-2 border-t border-slate-200">
        <Badge tone="info">Priority {booking.priority}</Badge>
        <Link href={ROUTES.executor.booking(booking.bookingId)} className="text-slate-900 hover:underline">
          Open Booking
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

      <Card className="hidden overflow-hidden p-0 lg:block border border-slate-200 bg-white rounded-3xl shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-100 text-xs font-bold uppercase tracking-[0.2em] text-slate-700">
              <tr>
                <th className="px-5 py-4">Service</th>
                <th className="px-5 py-4">Categories</th>
                <th className="px-5 py-4">Duration</th>
                <th className="px-5 py-4">Rating</th>
                <th className="px-5 py-4">Updated</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {bookings.map((booking) => (
                <tr key={booking.bookingId} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="space-y-0.5">
                      <Link href={ROUTES.executor.booking(booking.bookingId)} className="font-bold text-slate-900 hover:underline font-mono">
                        {booking.bookingId}
                      </Link>
                      <p className="text-xs font-medium text-slate-600">{booking.serviceName}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{formatTaxonomyList(booking.categories, "Service")}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{booking.workSession?.totalDurationMinutes ?? 0} min</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{booking.rating?.toFixed(1) ?? "--"}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800">{formatShortDate(booking.updatedAt)}</td>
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