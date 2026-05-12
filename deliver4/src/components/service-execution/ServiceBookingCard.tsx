import Link from "next/link";
import { Clock3, MapPin, Route, Timer } from "lucide-react";

import type { ServiceBookingSummary } from "@/types/serviceExecution";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { SERVICE_PRIORITY_TONES } from "@/constants/serviceExecution";

interface ServiceBookingCardProps {
  booking: ServiceBookingSummary;
}

export function ServiceBookingCard({ booking }: ServiceBookingCardProps) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Booking {booking.bookingId}</p>
          <h3 className="mt-2 text-lg font-semibold text-slate-100">{booking.serviceName}</h3>
          <p className="mt-1 text-sm text-slate-400">{booking.customerName}</p>
        </div>
        <ServiceStatusBadge status={booking.status} />
      </div>

      <div className="grid gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          <span>{booking.customerAddress}</span>
        </div>
        <div className="flex items-center gap-2">
          <Route className="h-4 w-4" />
          <span>{booking.category.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4" />
          <span>{booking.appointmentTime}</span>
        </div>
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4" />
          <span>{booking.estimatedDurationMinutes} min duration</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <span>Payment: {booking.paymentType.toUpperCase()}</span>
        <Badge tone={SERVICE_PRIORITY_TONES[booking.priority]}>Priority {booking.priority}</Badge>
      </div>

      <Link
        href={`/executor/booking/${booking.bookingId}`}
        className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--color-border)] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-[color:var(--color-ops-800)]"
      >
        Open booking
      </Link>
    </Card>
  );
}
