import Link from "next/link";
import { Timer } from "lucide-react";

import type { ServiceBookingDetail } from "@/types/serviceExecution";
import { ServiceStatusBadge } from "@/components/service-execution/ServiceStatusBadge";
import { WorkSessionTracker } from "@/components/service-execution/WorkSessionTracker";
import { Card } from "@/components/ui/Card";
import { ROUTES } from "@/constants/routes";

interface WorkSessionCardProps {
  booking: ServiceBookingDetail;
}

export function WorkSessionCard({ booking }: WorkSessionCardProps) {
  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Session {booking.bookingId}</p>
          <h3 className="mt-2 text-base font-semibold text-slate-100">{booking.serviceName}</h3>
        </div>
        <ServiceStatusBadge status={booking.status} />
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Timer className="h-4 w-4" />
        <span>{booking.workSession.totalDurationMinutes} minutes tracked</span>
      </div>

      <WorkSessionTracker session={booking.workSession} />

      <Link
        href={ROUTES.executor.booking(booking.bookingId)}
        className="inline-flex items-center justify-center gap-2 rounded-full border border-[color:var(--color-border)] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-[color:var(--color-ops-800)]"
      >
        Open booking
      </Link>
    </Card>
  );
}