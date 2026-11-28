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

const DEFAULT_WORK_SESSION = {
  startTime: null,
  pauseTime: null,
  resumeTime: null,
  completionTime: null,
  totalDurationMinutes: 0,
  isActive: false,
};

export function WorkSessionCard({ booking }: WorkSessionCardProps) {
  const session = booking.workSession ?? DEFAULT_WORK_SESSION;

  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 font-mono">Session {booking.bookingId}</p>
          <h3 className="mt-2 text-base font-bold text-slate-900">{booking.serviceName}</h3>
        </div>
        <ServiceStatusBadge status={booking.status} />
      </div>

      <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
        <Timer className="h-4 w-4 text-slate-900" />
        <span>{session.totalDurationMinutes} minutes tracked</span>
      </div>

      <WorkSessionTracker session={session} />

      <Link
        href={ROUTES.executor.booking(booking.bookingId)}
        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-black"
      >
        Open booking
      </Link>
    </Card>
  );
}