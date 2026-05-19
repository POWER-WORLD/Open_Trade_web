'use client';

import { ReactNode } from 'react';
import { Clock3, MapPin } from 'lucide-react';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';
import { formatDateTime, operationalToneStyles, type OperationalTone, statusLabel, toneForStatus } from '@/lib/deliveryAdmin';

export interface DeliveryTimelineEvent {
  label: string;
  timestamp?: string | Date | null;
  status?: string;
  description?: string;
  tone?: OperationalTone;
  meta?: ReactNode;
}

interface DeliveryTimelineCardProps {
  title: string;
  subtitle?: string;
  events: DeliveryTimelineEvent[];
  emptyState?: ReactNode;
  className?: string;
}

export function DeliveryTimelineCard({ title, subtitle, events, emptyState, className = '' }: DeliveryTimelineCardProps) {
  return (
    <section className={`rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-slate-400">{subtitle}</p> : null}
        </div>
        <MapPin className="h-5 w-5 text-slate-500" />
      </div>

      {events.length === 0 ? (
        emptyState || <div className="mt-4 rounded-xl border border-dashed border-slate-700/60 px-4 py-6 text-sm text-slate-400">No timeline events yet.</div>
      ) : (
        <div className="mt-4 space-y-4">
          {events.map((event, index) => {
            const tone = event.tone || toneForStatus(event.status);
            const style = operationalToneStyles[tone];
            return (
              <div key={`${event.label}-${index}`} className="relative pl-7">
                <div className={`absolute left-0 top-2 h-3.5 w-3.5 rounded-full border ${style.border} ${style.shell}`} />
                {index !== events.length - 1 ? <div className="absolute left-[7px] top-5 h-full w-px bg-slate-700/60" /> : null}
                <div className="space-y-2 rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-100">{event.label}</p>
                      {event.description ? <p className="text-sm text-slate-400">{event.description}</p> : null}
                    </div>
                    {event.status ? <DeliveryStatusBadge status={event.status} /> : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5" />
                      {formatDateTime(event.timestamp)}
                    </span>
                    <span className="text-slate-500">{statusLabel(event.status)}</span>
                  </div>
                  {event.meta ? <div className="pt-1">{event.meta}</div> : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
