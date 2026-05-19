"use client";

import type { ServiceCalendarDay } from "@/hooks/useServiceDetail";

type ServiceAvailabilityProps = {
  calendarDays: ServiceCalendarDay[];
  workingHours: string;
  emergencyAvailable: boolean;
  holidayMode: boolean;
};

export function ServiceAvailability({ calendarDays, workingHours, emergencyAvailable, holidayMode }: ServiceAvailabilityProps) {
  const previewDays = calendarDays.slice(0, 10);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Availability and Scheduling</h3>
          <p className="text-sm text-slate-600">Choose your preferred date and slot during working hours.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">{workingHours}</span>
          <span className={`rounded-full px-2.5 py-1 ${holidayMode ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
            {holidayMode ? "Holiday mode" : "Bookings open"}
          </span>
          {emergencyAvailable ? <span className="rounded-full bg-rose-100 px-2.5 py-1 text-rose-700">Emergency support</span> : null}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {previewDays.map((day) => (
          <article key={day.isoDate} className={`rounded-xl border p-3 ${day.available ? "border-emerald-200 bg-emerald-50/40" : "border-slate-200 bg-slate-50"}`}>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{day.dayLabel}</p>
            <p className="text-sm font-semibold text-slate-900">{day.dateLabel}</p>
            <p className={`mt-1 text-xs ${day.available ? "text-emerald-700" : "text-slate-500"}`}>{day.available ? "Available" : "Unavailable"}</p>
            {day.available ? <p className="mt-1 text-[11px] text-slate-600">{day.slotPreview.join(" | ")}</p> : null}
          </article>
        ))}
      </div>
    </section>
  );
}
