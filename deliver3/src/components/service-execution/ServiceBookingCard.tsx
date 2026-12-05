import Link from "next/link";
import { Clock3, MapPin, Route, Timer } from "lucide-react";

import type { ServiceBookingSummary } from "@/types/serviceExecution";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { SERVICE_PRIORITY_TONES } from "@/constants/serviceExecution";
import { formatTaxonomyList } from "@/lib/taxonomy";

interface ServiceBookingCardProps {
  booking: ServiceBookingSummary;
}

export function ServiceBookingCard({ booking }: ServiceBookingCardProps) {
  return (
    <Card className="flex flex-col gap-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 font-mono">Booking {booking.bookingId}</p>
          <h3 className="mt-1 text-lg font-bold text-slate-900">{booking.serviceName}</h3>
          <p className="mt-1 text-xs font-semibold text-slate-600">{booking.customerName}</p>
        </div>
        <ServiceStatusBadge status={booking.status} />
      </div>

      <div className="grid gap-2 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-slate-900" />
          <span>{booking.customerAddress}</span>
        </div>
        <div className="flex items-center gap-2">
          <Route className="h-4 w-4 text-slate-900" />
          <span>{formatTaxonomyList(booking.categories, "Service")}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-slate-900" />
          <span>{booking.appointmentTime}</span>
        </div>
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-slate-900" />
          <span>{booking.estimatedDurationMinutes} min duration</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-700 pt-2 border-t border-slate-200">
        <span>Payment: {booking.paymentType.toUpperCase()}</span>
        <Badge tone={SERVICE_PRIORITY_TONES[booking.priority]}>Priority {booking.priority}</Badge>
      </div>

      <Link
        href={`/executor/booking/${booking.bookingId}`}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white transition hover:bg-black"
      >
        Open Booking
      </Link>
    </Card>
  );
}
