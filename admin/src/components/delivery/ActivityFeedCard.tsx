'use client';

import { ReactNode } from 'react';
import { Clock3, ChevronRight } from 'lucide-react';
import { operationalToneStyles, formatDateTime, type OperationalTone } from '@/lib/deliveryAdmin';

export interface ActivityFeedItem {
  id: string;
  title: string;
  description?: string;
  timestamp?: string | Date | null;
  tone?: OperationalTone;
  icon?: ReactNode;
  meta?: string;
}

interface ActivityFeedCardProps {
  title: string;
  subtitle?: string;
  items: ActivityFeedItem[];
  emptyState?: ReactNode;
  className?: string;
}

export function ActivityFeedCard({ title, subtitle, items, emptyState, className = '' }: ActivityFeedCardProps) {
  return (
    <section className={`rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-slate-400">{subtitle}</p> : null}
        </div>
        <ChevronRight className="h-5 w-5 text-slate-500" />
      </div>

      {items.length === 0 ? (
        emptyState || <div className="mt-4 rounded-xl border border-dashed border-slate-700/60 px-4 py-6 text-sm text-slate-400">No activity yet.</div>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const tone = item.tone || 'slate';
            const style = operationalToneStyles[tone];

            return (
              <article key={item.id} className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${style.border} ${style.shell}`}>
                    {item.icon || <Clock3 className={`h-4 w-4 ${style.icon}`} />}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-100">{item.title}</h4>
                      <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}>
                        {tone}
                      </span>
                    </div>
                    {item.description ? <p className="text-sm leading-5 text-slate-400">{item.description}</p> : null}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 className="h-3.5 w-3.5" />
                        {formatDateTime(item.timestamp)}
                      </span>
                      {item.meta ? <span>{item.meta}</span> : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
