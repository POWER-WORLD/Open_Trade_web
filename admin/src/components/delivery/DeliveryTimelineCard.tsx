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
    <section className={`rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-900">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-zinc-500">{subtitle}</p> : null}
        </div>
        <MapPin className="h-5 w-5 text-zinc-400" />
      </div>

      {events.length === 0 ? (
        emptyState || <div className="mt-4 rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-sm text-zinc-500">No timeline events yet.</div>
      ) : (
        <div className="mt-4 space-y-4">
          {events.map((event, index) => {
            return (
              <div key={`${event.label}-${index}`} className="relative pl-7">
                <div className="absolute left-0 top-2 h-3.5 w-3.5 rounded-full border border-zinc-900 bg-zinc-900" />
                {index !== events.length - 1 ? <div className="absolute left-[6px] top-5 h-full w-px bg-zinc-200" /> : null}
                <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-zinc-900 text-sm">{event.label}</p>
                      {event.description ? <p className="text-sm text-zinc-600 mt-0.5">{event.description}</p> : null}
                    </div>
                    {event.status ? <DeliveryStatusBadge status={event.status} /> : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5 text-zinc-400" />
                      {formatDateTime(event.timestamp)}
                    </span>
                    <span className="text-zinc-400 font-medium">{statusLabel(event.status)}</span>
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
