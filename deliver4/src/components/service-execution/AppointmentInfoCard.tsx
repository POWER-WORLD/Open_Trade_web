import { Card } from "@/components/ui/Card";
import type { ServiceBookingDetail } from "@/types/serviceExecution";

export function AppointmentInfoCard({ booking }: { booking: ServiceBookingDetail }) {
  return (
    <Card className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-100">Appointment & location</h3>
      <div className="grid gap-3 text-xs text-slate-400 sm:grid-cols-2">
        <div>
          <p className="uppercase tracking-[0.2em]">Window</p>
          <p className="mt-1 text-slate-100">
            {booking.appointmentWindow.start} - {booking.appointmentWindow.end}
          </p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Estimated duration</p>
          <p className="mt-1 text-slate-100">{booking.estimatedDurationMinutes} minutes</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Location</p>
          <p className="mt-1 text-slate-100">{booking.serviceAddress.label}</p>
          <p>{booking.serviceAddress.address}</p>
        </div>
        <div>
          <p className="uppercase tracking-[0.2em]">Tracking</p>
          <p className="mt-1 text-slate-100">{booking.liveTracking.routeStatus}</p>
          <p>{booking.liveTracking.etaMinutes ?? "--"} mins ETA</p>
        </div>
      </div>
    </Card>
  );
}
