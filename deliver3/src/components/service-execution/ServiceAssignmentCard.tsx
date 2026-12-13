import Link from "next/link";
import { Clock3, MapPin, Route, Timer, Wrench } from "lucide-react";

import type { ServiceBookingDetail } from "@/types/serviceExecution";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SERVICE_PRIORITY_TONES } from "@/constants/serviceExecution";
import { ROUTES } from "@/constants/routes";
import { formatTaxonomyList } from "@/lib/taxonomy";

interface ServiceAssignmentCardProps {
  booking: ServiceBookingDetail;
}

export function ServiceAssignmentCard({ booking }: ServiceAssignmentCardProps) {
  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 font-mono">Service {booking.bookingId}</p>
          <h3 className="mt-2 text-lg font-bold text-slate-900">{booking.serviceName}</h3>
          <p className="mt-1 text-sm font-medium text-slate-600">{booking.customerName}</p>
        </div>
        <ServiceStatusBadge status={booking.status} />
      </div>

      <div className="grid gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-slate-900" />
          <span>{booking.customerAddress}</span>
        </div>
        <div className="flex items-center gap-2">
          <Route className="h-4 w-4 text-slate-900" />
          <span>
            {formatTaxonomyList(booking.categories, "Service")}
            {booking.subcategories?.length ? ` - ${formatTaxonomyList(booking.subcategories)}` : ""}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-slate-900" />
          <span>{booking.appointmentTime}</span>
        </div>
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-slate-900" />
          <span>{booking.estimatedDurationMinutes} min duration</span>
        </div>
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-slate-900" />
          <span>{booking.liveTracking?.routeStatus ?? "Scheduled"} - {booking.liveTracking?.etaMinutes ?? 0} mins ETA</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-700 pt-2 border-t border-slate-200">
        <span>Payment: {(booking.paymentType ?? "prepaid").toUpperCase()}</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {booking.otpStatus?.verified ? (
            <Badge tone="success">OTP Verified</Badge>
          ) : booking.otpStatus?.dispatched ? (
            <Badge tone="warning">OTP Sent</Badge>
          ) : null}
          <Badge tone={SERVICE_PRIORITY_TONES[booking.priority] ?? "default"}>Priority {booking.priority}</Badge>
        </div>
      </div>

      <Link
        href={ROUTES.executor.booking(booking.bookingId)}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-black"
      >
        Open service
      </Link>
    </Card>
  );
}