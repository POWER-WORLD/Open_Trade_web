"use client";

import { memo, useMemo } from "react";
import type { ServiceCalendarDay } from "@/hooks/useServiceDetail";
import { AppIcon } from "@/components/ui/AppIcon";

type ServiceAvailabilityProps = {
  calendarDays: ServiceCalendarDay[];
  workingHours: string;
  emergencyAvailable: boolean;
  holidayMode: boolean;
};

export const ServiceAvailability = memo(function ServiceAvailability({
  calendarDays,
  workingHours,
  emergencyAvailable,
  holidayMode,
}: ServiceAvailabilityProps) {
  const previewDays = useMemo(() => calendarDays.slice(0, 10), [calendarDays]);

  return (
    <section
      aria-label="Provider schedule and slot availability"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 sm:text-lg">
            Schedule & Real-Time Availability
          </h3>
          <p className="text-xs text-slate-500">
            View upcoming open slots and working hours. Book your time during checkout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
            <AppIcon name="clock" className="text-slate-400" />
            {workingHours}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
              holidayMode
                ? "bg-amber-100 text-amber-800 border border-amber-200"
                : "bg-emerald-100 text-emerald-800 border border-emerald-200"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${holidayMode ? "bg-amber-500" : "bg-emerald-500"}`} />
            {holidayMode ? "Holiday Mode Active" : "Bookings Active"}
          </span>
          {emergencyAvailable && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 font-semibold text-rose-800 border border-rose-200">
              <AppIcon name="truck-medical" className="text-rose-600" />
              Emergency Available
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {previewDays.map((day) => (
          <article
            key={day.isoDate}
            className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all ${
              day.available
                ? "border-emerald-200/90 bg-emerald-50/40 hover:bg-emerald-50"
                : "border-slate-200/90 bg-slate-50/70 opacity-60"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {day.dayLabel}
                </p>
                <span
                  className={`h-2 w-2 rounded-full ${
                    day.available ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                />
              </div>
              <p className="mt-1 text-sm font-extrabold text-slate-900">{day.dateLabel}</p>
              <p className={`mt-0.5 text-xs font-semibold ${day.available ? "text-emerald-700" : "text-slate-500"}`}>
                {day.available ? "Available" : "No Slots"}
              </p>
            </div>

            {day.available && day.slotPreview && day.slotPreview.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1 border-t border-emerald-100 pt-2">
                {day.slotPreview.slice(0, 2).map((slot) => (
                  <span
                    key={`${day.isoDate}-${slot}`}
                    className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow-xs border border-emerald-200/60"
                  >
                    {slot}
                  </span>
                ))}
                {day.slotPreview.length > 2 && (
                  <span className="text-[10px] font-bold text-emerald-800 self-center">
                    +{day.slotPreview.length - 2}
                  </span>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
});

ServiceAvailability.displayName = "ServiceAvailability";
