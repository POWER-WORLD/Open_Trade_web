'use client';

import { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';
import { deliveryProgressFromStatus, formatDateTime, operationalToneStyles, type OperationalTone } from '@/lib/deliveryAdmin';

interface DeliveryProgressStep {
  label: string;
  description?: string;
  timestamp?: string | Date | null;
  completed?: boolean;
}

interface DeliveryProgressTrackerProps {
  status: string;
  steps: DeliveryProgressStep[];
  progress?: number;
  title?: string;
  subtitle?: string;
  footer?: ReactNode;
}

export function DeliveryProgressTracker({ status, steps, progress, title = 'Delivery Progress', subtitle, footer }: DeliveryProgressTrackerProps) {
  const snapshot = deliveryProgressFromStatus(status);
  const value = progress ?? snapshot.percent;
  const tone: OperationalTone = snapshot.tone;
  const style = operationalToneStyles[tone];

  return (
    <section className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-100">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-slate-400">{subtitle}</p> : null}
        </div>
        <DeliveryStatusBadge status={status} />
      </div>

      <div className="mt-4 rounded-2xl border border-slate-700/40 bg-slate-900/40 p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className={`text-sm font-medium ${style.title}`}>{snapshot.label}</p>
            <p className={`mt-1 text-3xl font-bold ${style.value}`}>{value}%</p>
          </div>
          <div className={`rounded-full border px-3 py-1 text-xs font-semibold ${style.badge}`}>Live</div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-700/60">
          <div className={`h-full rounded-full ${style.shell}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {steps.map((step, index) => {
          const completed = step.completed ?? index <= Math.round((Math.min(100, Math.max(0, value)) / 100) * (steps.length - 1));
          return (
            <div key={`${step.label}-${index}`} className="flex items-start gap-3 rounded-xl border border-slate-700/40 bg-slate-900/40 p-3">
              <div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${completed ? `${style.border} ${style.shell}` : 'border-slate-600/50 bg-slate-800/70'}`}>
                {completed ? <Check className="h-3.5 w-3.5 text-white" /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-100">{step.label}</p>
                  {step.timestamp ? <span className="text-xs text-slate-500">{formatDateTime(step.timestamp)}</span> : null}
                </div>
                {step.description ? <p className="mt-1 text-sm text-slate-400">{step.description}</p> : null}
              </div>
            </div>
          );
        })}
      </div>

      {footer ? <div className="mt-4 border-t border-slate-700/40 pt-4">{footer}</div> : null}
    </section>
  );
}
