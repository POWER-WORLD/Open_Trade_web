import React, { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type BadgeTone = 'neutral' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';

type TimelineStep = {
  id: string;
  label: string;
  helperText?: string;
};

type SummaryRow = {
  label: string;
  value: string;
  helperText?: string;
};

type ActivityEntry = {
  label: string;
  value: string;
  helperText?: string;
  tone?: BadgeTone;
};

type InformationItem = {
  label: string;
  value: string;
  helperText?: string;
};

type DocumentAction = {
  label: string;
  description: string;
  onClick: () => void;
  tone?: BadgeTone;
  disabled?: boolean;
};

const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-50 text-slate-700 ring-slate-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
};

function normalizeStatus(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '_');
}

export function OperationalStatusBadge({
  label,
  tone = 'neutral',
  className,
}: {
  label: string;
  tone?: BadgeTone;
  className?: string;
}): JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1',
        BADGE_TONE_CLASSES[tone],
        className
      )}
    >
      {label}
    </span>
  );
}

function TimelineCard({ status, steps, cancelledLabel, cancelledTone, completedTone, className }: {
  status: string;
  steps: TimelineStep[];
  cancelledLabel: string;
  cancelledTone: BadgeTone;
  completedTone: BadgeTone;
  className?: string;
}): JSX.Element {
  const normalizedStatus = normalizeStatus(status);

  if (normalizedStatus === 'cancelled' || normalizedStatus === 'failed') {
    return (
      <div className={cn('flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold', BADGE_TONE_CLASSES[cancelledTone], className)}>
        {cancelledLabel}
      </div>
    );
  }

  const currentIndex = Math.max(
    0,
    steps.findIndex((step) => normalizeStatus(step.id) === normalizedStatus)
  );

  return (
    <div className={cn('grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4', className)} style={{ gridTemplateColumns: `repeat(${Math.max(1, steps.length)}, minmax(0, 1fr))` }}>
      {steps.map((step, index) => {
        const done = index <= currentIndex;
        const active = index === currentIndex;
        const toneClass = done ? BADGE_TONE_CLASSES[completedTone] : BADGE_TONE_CLASSES.neutral;

        return (
          <div key={step.id} className="flex flex-col items-center gap-2 text-center">
            <div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full border text-sm font-bold transition',
                done ? 'border-transparent bg-slate-950 text-white' : 'border-slate-200 bg-white text-slate-400',
                active && 'shadow-md',
                toneClass
              )}
            >
              {done ? '•' : index + 1}
            </div>
            <div>
              <p className={cn('text-xs font-semibold', done ? 'text-slate-900' : 'text-slate-400')}>{step.label}</p>
              {step.helperText ? <p className="mt-1 text-[11px] text-slate-500">{step.helperText}</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function OrderTimeline({ status, className }: { status: string; className?: string }): JSX.Element {
  return (
    <TimelineCard
      status={status}
      className={className}
      cancelledLabel="Order cancelled or returned flow closed"
      cancelledTone="rose"
      completedTone="emerald"
      steps={[
        { id: 'pending', label: 'Placed', helperText: 'Order received' },
        { id: 'confirmed', label: 'Confirmed', helperText: 'Seller approved' },
        { id: 'processing', label: 'Processing', helperText: 'Warehouse in motion' },
        { id: 'packed', label: 'Packed', helperText: 'Ready for dispatch' },
        { id: 'pickup_requested', label: 'Pickup requested', helperText: 'Courier assignment' },
        { id: 'shipped', label: 'Shipped', helperText: 'In courier network' },
        { id: 'in_transit', label: 'In transit', helperText: 'Moving to local hub' },
        { id: 'out_for_delivery', label: 'Out for delivery', helperText: 'Last mile delivery' },
        { id: 'delivered', label: 'Delivered', helperText: 'Completed order' },
      ]}
    />
  );
}

export function BookingTimeline({ status, className }: { status: string; className?: string }): JSX.Element {
  return (
    <TimelineCard
      status={status}
      className={className}
      cancelledLabel="Booking cancelled or failed execution"
      cancelledTone="rose"
      completedTone="emerald"
      steps={[
        { id: 'pending', label: 'Created', helperText: 'Request received' },
        { id: 'confirmed', label: 'Confirmed', helperText: 'Service approved' },
        { id: 'executor_assigned', label: 'Executor assigned', helperText: 'Partner allocated' },
        { id: 'in_progress', label: 'In progress', helperText: 'Work underway' },
        { id: 'paused', label: 'Paused', helperText: 'Awaiting resume' },
        { id: 'completed', label: 'Completed', helperText: 'Service finished' },
      ]}
    />
  );
}

export function PaymentSummaryCard({
  title,
  subtitle,
  rows,
  totalLabel,
  totalValue,
  settlementLabel,
  settlementTone = 'blue',
  className,
}: {
  title: string;
  subtitle?: string;
  rows: SummaryRow[];
  totalLabel: string;
  totalValue: string;
  settlementLabel?: string;
  settlementTone?: BadgeTone;
  className?: string;
}): JSX.Element {
  return (
    <section className={cn('rounded-3xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{subtitle}</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">{title}</h2>
        </div>
        <OperationalStatusBadge label={totalLabel} tone={settlementTone} />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{row.label}</p>
            <p className="mt-3 text-sm font-semibold text-slate-950">{row.value}</p>
            {row.helperText ? <p className="mt-1 text-xs text-slate-500">{row.helperText}</p> : null}
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-950 px-4 py-4 text-white">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-white/50">{totalLabel}</p>
            {settlementLabel ? <p className="mt-1 text-sm text-white/70">{settlementLabel}</p> : null}
          </div>
          <p className="text-xl font-semibold">{totalValue}</p>
        </div>
      </div>
    </section>
  );
}

export function LogisticsInfoCard({
  title,
  subtitle,
  items,
  footer,
  className,
}: {
  title: string;
  subtitle?: string;
  items: InformationItem[];
  footer?: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <section className={cn('rounded-3xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{subtitle}</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-950">{title}</h2>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{item.label}</p>
            <p className="mt-3 text-sm font-semibold text-slate-950">{item.value}</p>
            {item.helperText ? <p className="mt-1 text-xs text-slate-500">{item.helperText}</p> : null}
          </div>
        ))}
      </div>

      {footer ? <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-white p-4 text-sm text-slate-600">{footer}</div> : null}
    </section>
  );
}

export function AssignmentCard({
  title,
  subtitle,
  items,
  actionLabel,
  onAction,
  actionTone = 'blue',
  disabledAction = false,
  className,
}: {
  title: string;
  subtitle?: string;
  items: InformationItem[];
  actionLabel: string;
  onAction: () => void;
  actionTone?: BadgeTone;
  disabledAction?: boolean;
  className?: string;
}): JSX.Element {
  return (
    <section className={cn('rounded-3xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{subtitle}</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">{title}</h2>
        </div>
        <button
          type="button"
          onClick={onAction}
          disabled={disabledAction}
          className={cn(
            'rounded-2xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
            actionTone === 'blue' && 'bg-blue-500 text-white hover:bg-blue-600',
            actionTone === 'emerald' && 'bg-emerald-500 text-white hover:bg-emerald-600',
            actionTone === 'amber' && 'bg-amber-500 text-white hover:bg-amber-600',
            actionTone === 'rose' && 'bg-rose-500 text-white hover:bg-rose-600',
            actionTone === 'violet' && 'bg-violet-500 text-white hover:bg-violet-600',
            actionTone === 'neutral' && 'bg-slate-950 text-white hover:bg-slate-800'
          )}
        >
          {actionLabel}
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{item.label}</p>
            <p className="mt-3 text-sm font-semibold text-slate-950">{item.value}</p>
            {item.helperText ? <p className="mt-1 text-xs text-slate-500">{item.helperText}</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ActivityTimelineCard({
  title,
  subtitle,
  entries,
  className,
}: {
  title: string;
  subtitle?: string;
  entries: ActivityEntry[];
  className?: string;
}): JSX.Element {
  return (
    <section className={cn('rounded-3xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{subtitle}</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-950">{title}</h2>
      </div>

      <div className="mt-5 space-y-3">
        {entries.map((entry) => (
          <div key={`${entry.label}-${entry.value}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{entry.label}</p>
                {entry.helperText ? <p className="mt-1 text-xs text-slate-500">{entry.helperText}</p> : null}
              </div>
              <OperationalStatusBadge label={entry.value} tone={entry.tone ?? 'neutral'} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ShippingStatusCard({
  title,
  subtitle,
  status,
  items,
  className,
}: {
  title: string;
  subtitle?: string;
  status: { label: string; tone?: BadgeTone };
  items: InformationItem[];
  className?: string;
}): JSX.Element {
  return (
    <section className={cn('rounded-3xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{subtitle}</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">{title}</h2>
        </div>
        <OperationalStatusBadge label={status.label} tone={status.tone ?? 'neutral'} />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{item.label}</p>
            <p className="mt-3 text-sm font-semibold text-slate-950">{item.value}</p>
            {item.helperText ? <p className="mt-1 text-xs text-slate-500">{item.helperText}</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ServiceProgressCard({
  title,
  subtitle,
  progressLabel,
  progressValue,
  steps,
  currentStep,
  className,
}: {
  title: string;
  subtitle?: string;
  progressLabel: string;
  progressValue: number;
  steps: string[];
  currentStep: string;
  className?: string;
}): JSX.Element {
  const stepIndex = Math.max(
    0,
    steps.findIndex((step) => step.trim().toLowerCase() === currentStep.trim().toLowerCase())
  );
  const progressWidth = Math.min(100, Math.max(0, progressValue));

  return (
    <section className={cn('rounded-3xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{subtitle}</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-950">{title}</h2>
        </div>
        <OperationalStatusBadge label={progressLabel} tone="violet" />
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>Progress</span>
          <span className="font-semibold text-slate-950">{progressWidth}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-slate-950" style={{ width: `${progressWidth}%` }} />
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {steps.map((step, index) => {
          const done = index <= stepIndex;
          return (
            <div key={step} className={cn('rounded-2xl border p-4', done ? 'border-violet-200 bg-violet-50' : 'border-slate-200 bg-slate-50')}>
              <p className={cn('text-sm font-semibold', done ? 'text-violet-900' : 'text-slate-500')}>{step}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function InvoicePanel({
  title,
  subtitle,
  documents,
  className,
}: {
  title: string;
  subtitle?: string;
  documents: DocumentAction[];
  className?: string;
}): JSX.Element {
  return (
    <section className={cn('rounded-3xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{subtitle}</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-950">{title}</h2>
      </div>

      <div className="mt-5 grid gap-3">
        {documents.map((documentAction) => (
          <button
            key={documentAction.label}
            type="button"
            onClick={documentAction.onClick}
            disabled={documentAction.disabled}
            className={cn(
              'rounded-2xl border px-4 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-60',
              documentAction.tone === 'emerald' && 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100',
              documentAction.tone === 'blue' && 'border-blue-200 bg-blue-50 hover:bg-blue-100',
              documentAction.tone === 'amber' && 'border-amber-200 bg-amber-50 hover:bg-amber-100',
              documentAction.tone === 'violet' && 'border-violet-200 bg-violet-50 hover:bg-violet-100',
              documentAction.tone === 'rose' && 'border-rose-200 bg-rose-50 hover:bg-rose-100',
              (!documentAction.tone || documentAction.tone === 'neutral') && 'border-slate-200 bg-slate-50 hover:bg-slate-100'
            )}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-950">{documentAction.label}</p>
                <p className="mt-1 text-xs text-slate-600">{documentAction.description}</p>
              </div>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Open</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
