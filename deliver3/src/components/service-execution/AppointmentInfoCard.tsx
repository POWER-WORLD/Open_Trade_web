import { Card } from "@/components/ui/Card";
import type { ServiceBookingDetail } from "@/types/serviceExecution";

export function AppointmentInfoCard({ booking }: { booking: ServiceBookingDetail }) {
  return (
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <h3 className="text-sm font-bold text-slate-900">Appointment & Location</h3>
      <div className="grid gap-3 text-xs font-medium text-slate-600 sm:grid-cols-2">
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Window</p>
          <p className="mt-1 text-slate-900 font-bold">
            {booking.appointmentWindow?.start ?? "--"} - {booking.appointmentWindow?.end ?? "--"}
          </p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Estimated Duration</p>
          <p className="mt-1 text-slate-900 font-bold">{booking.estimatedDurationMinutes ?? 0} minutes</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Location</p>
          <p className="mt-1 text-slate-900 font-bold">{booking.serviceAddress?.label ?? "Service Location"}</p>
          <p className="text-slate-600">{booking.serviceAddress?.address ?? booking.customerAddress}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-[0.2em] text-slate-500 text-[10px]">Tracking</p>
          <p className="mt-1 text-slate-900 font-bold">{booking.liveTracking?.routeStatus ?? "Scheduled"}</p>
          <p className="text-slate-600">{booking.liveTracking?.etaMinutes ?? "--"} mins ETA</p>
        </div>
      </div>
    </Card>
  );
}
