'use client';

import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Clock3, Shield, Smartphone, UserCheck } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Sparkline } from '@/components/ui/Sparkline';
import { operationalToneChartColors, operationalToneStyles, statusLabel, toneForStatus, formatDateTime, formatRelativeTime, type OperationalTone } from '@/lib/workforceAdmin';

export interface WorkforceMetric {
  label: string;
  value: string | number;
  tone?: OperationalTone;
  description?: string;
}

export interface WorkforceChip {
  label: string;
  tone?: OperationalTone;
}

export interface WorkforceProfileHeaderProps {
  imageUrl?: string | null;
  initials: string;
  employeeId: string;
  fullName: string;
  subtitle: string;
  status: string;
  online?: boolean;
  chips?: WorkforceChip[];
  metrics?: WorkforceMetric[];
  actions?: ReactNode;
  className?: string;
}

export function WorkforceStatusBadge({ status, online = false, className = '' }: { status: string; online?: boolean; className?: string }) {
  const normalized = String(status || '').toLowerCase();
  const tone = normalized === 'deleted' ? 'rose' : toneForStatus(normalized);
  const style = operationalToneStyles[tone];
  const label = statusLabel(status);

  return (
    <span
      role="status"
      aria-label={`Status: ${label.toLowerCase()}`}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${style.badge} ${className}`}
    >
      <span className={`h-2 w-2 rounded-full ${online ? 'bg-zinc-900 ring-1 ring-zinc-400' : 'bg-zinc-300'}`} aria-hidden />
      <span>{label}</span>
    </span>
  );
}

export function WorkforceProfileHeader({
  imageUrl,
  initials,
  employeeId,
  fullName,
  subtitle,
  status,
  online = false,
  chips = [],
  metrics = [],
  actions,
  className = '',
}: WorkforceProfileHeaderProps) {
  return (
    <section className={`rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs ${className}`}>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 text-xl font-bold text-zinc-900 shadow-xs">
            {imageUrl ? <img src={imageUrl} alt={fullName} className="h-full w-full object-cover" /> : initials}
          </div>
          <div className="min-w-0 space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">{employeeId}</p>
              <h1 className="text-3xl font-bold tracking-tight text-zinc-900">{fullName}</h1>
              <p className="max-w-3xl text-sm leading-6 text-zinc-500">{subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <WorkforceStatusBadge status={status} online={online} />
              {chips.map((chip) => {
                const tone = chip.tone || 'slate';
                const style = operationalToneStyles[tone];
                return (
                  <span key={chip.label} className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${style.badge}`}>
                    {chip.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {actions ? <div className="flex flex-wrap items-center gap-2 xl:justify-end">{actions}</div> : null}
      </div>

      {metrics.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => {
            const tone = metric.tone || 'slate';
            const style = operationalToneStyles[tone];

            return (
              <div key={metric.label} className={`rounded-2xl border ${style.border} ${style.shell} p-4`}>
                <p className={`text-xs font-medium ${style.title}`}>{metric.label}</p>
                <p className={`mt-2 text-2xl font-bold tracking-tight ${style.value}`}>{metric.value}</p>
                {metric.description ? <p className="mt-1 text-xs leading-5 text-zinc-500">{metric.description}</p> : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

interface WorkforceAnalyticsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  tone?: OperationalTone;
  sparkline?: number[];
  trend?: {
    value: number;
    direction?: 'up' | 'down';
    label?: string;
  };
  details?: string;
  className?: string;
}

export function WorkforceAnalyticsCard({ title, value, icon, tone = 'slate', sparkline, trend, details, className = '' }: WorkforceAnalyticsCardProps) {
  const style = operationalToneStyles[tone];
  const TrendIcon = trend?.direction === 'down' ? ArrowDownRight : ArrowUpRight;

  return (
    <div className={`rounded-2xl border ${style.border} ${style.shell} p-5 shadow-xs ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={`text-sm font-medium ${style.title}`}>{title}</p>
          <p className={`mt-2 text-3xl font-bold tracking-tight ${style.value}`}>{value}</p>
          {details ? <p className="mt-1 text-xs leading-5 text-zinc-500">{details}</p> : null}
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl border ${style.border} ${style.icon}`}>
          {icon}
        </div>
      </div>

      {(sparkline || trend) ? (
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-zinc-200 pt-4">
          {sparkline ? <Sparkline values={sparkline} color={operationalToneChartColors[tone]} label={title} /> : <span />}
          {trend ? (
            <div className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${style.badge}`}>
              <TrendIcon className="h-3.5 w-3.5" />
              <span>{trend.direction === 'down' ? '-' : '+'}{Math.abs(trend.value)}%{trend.label ? ` ${trend.label}` : ''}</span>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export interface WorkforceChartPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

interface WorkforcePerformanceChartProps {
  title: string;
  subtitle?: string;
  data: WorkforceChartPoint[];
  chartType?: 'line' | 'bar';
  tone?: OperationalTone;
  valueLabel?: string;
  secondaryLabel?: string;
  emptyState?: ReactNode;
  className?: string;
}

export function WorkforcePerformanceChart({
  title,
  subtitle,
  data,
  chartType = 'line',
  tone = 'blue',
  valueLabel = 'Value',
  secondaryLabel,
  emptyState,
  className = '',
}: WorkforcePerformanceChartProps) {
  const color = operationalToneChartColors[tone];
  const secondaryColor = '#71717a';

  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-zinc-900">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-zinc-500">{subtitle}</p> : null}
        </div>
        <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700">
          {chartType === 'bar' ? 'Bar chart' : 'Line chart'}
        </span>
      </div>

      {data.length === 0 ? (
        emptyState || <div className="mt-4 rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-400">No chart data available.</div>
      ) : (
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'bar' ? (
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.8} />
                <XAxis dataKey="label" tick={{ fill: '#71717a', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#71717a', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#09090b', border: '1px solid #27272a', borderRadius: 12, color: '#ffffff' }} />
                <Bar dataKey="value" name={valueLabel} fill={color} radius={[8, 8, 0, 0]} />
                {secondaryLabel ? <Bar dataKey="secondaryValue" name={secondaryLabel} fill={secondaryColor} radius={[8, 8, 0, 0]} /> : null}
              </BarChart>
            ) : (
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" opacity={0.8} />
                <XAxis dataKey="label" tick={{ fill: '#71717a', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#71717a', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#09090b', border: '1px solid #27272a', borderRadius: 12, color: '#ffffff' }} />
                <Line type="monotone" dataKey="value" name={valueLabel} stroke={color} strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                {secondaryLabel ? <Line type="monotone" dataKey="secondaryValue" name={secondaryLabel} stroke={secondaryColor} strokeWidth={2} strokeDasharray="5 5" dot={{ r: 2 }} /> : null}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export interface WorkforceTimelineEvent {
  id: string;
  label: string;
  description?: string;
  timestamp?: string | Date | null;
  status?: string;
  tone?: OperationalTone;
  meta?: ReactNode;
}

interface WorkforceActivityTimelineProps {
  title: string;
  subtitle?: string;
  events: WorkforceTimelineEvent[];
  emptyState?: ReactNode;
  className?: string;
}

export function WorkforceActivityTimeline({ title, subtitle, events, emptyState, className = '' }: WorkforceActivityTimelineProps) {
  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-zinc-900">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-zinc-500">{subtitle}</p> : null}
        </div>
        <Clock3 className="h-5 w-5 text-zinc-400" />
      </div>

      {events.length === 0 ? (
        emptyState || <div className="mt-4 rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-400">No timeline events yet.</div>
      ) : (
        <div className="mt-4 space-y-4">
          {events.map((event, index) => {
            const tone = event.tone || toneForStatus(event.status);
            const style = operationalToneStyles[tone];

            return (
              <div key={event.id} className="relative pl-7">
                <div className={`absolute left-0 top-2 h-3.5 w-3.5 rounded-full border ${style.border} ${style.shell}`} />
                {index !== events.length - 1 ? <div className="absolute left-[7px] top-5 h-full w-px bg-zinc-200" /> : null}
                <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-zinc-900">{event.label}</p>
                      {event.description ? <p className="text-sm text-zinc-500">{event.description}</p> : null}
                    </div>
                    {event.status ? <WorkforceStatusBadge status={event.status} /> : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 className="h-3.5 w-3.5" />
                      {formatDateTime(event.timestamp)}
                    </span>
                    <span className="text-zinc-400">{formatRelativeTime(event.timestamp)}</span>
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

export interface WorkforceAssignmentItem {
  id: string;
  title: string;
  subtitle?: string;
  status: string;
  tone?: OperationalTone;
  meta?: ReactNode;
  actions?: ReactNode;
}

interface WorkforceAssignmentPanelProps {
  title: string;
  subtitle?: string;
  items: WorkforceAssignmentItem[];
  emptyState?: ReactNode;
  toolbar?: ReactNode;
  className?: string;
}

export function WorkforceAssignmentPanel({ title, subtitle, items, emptyState, toolbar, className = '' }: WorkforceAssignmentPanelProps) {
  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-zinc-900">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-zinc-500">{subtitle}</p> : null}
        </div>
        {toolbar ? <div className="flex flex-wrap items-center gap-2">{toolbar}</div> : null}
      </div>

      {items.length === 0 ? (
        emptyState || <div className="mt-4 rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-sm text-zinc-400">No assignments available.</div>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const tone = item.tone || toneForStatus(item.status);
            const style = operationalToneStyles[tone];

            return (
              <article key={item.id} className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-zinc-900">{item.title}</p>
                      <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}>{statusLabel(item.status)}</span>
                    </div>
                    {item.subtitle ? <p className="text-sm leading-5 text-zinc-500">{item.subtitle}</p> : null}
                    {item.meta ? <div className="pt-1 text-sm text-zinc-700">{item.meta}</div> : null}
                  </div>
                  {item.actions ? <div className="flex flex-wrap items-center gap-2 lg:justify-end">{item.actions}</div> : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export interface WorkforceSecurityEvent {
  id: string;
  label: string;
  description?: string;
  timestamp?: string | Date | null;
  tone?: OperationalTone;
}

interface WorkforceSecurityPanelProps {
  title: string;
  subtitle?: string;
  accountStatus: string;
  online?: boolean;
  lastLoginAt?: string | Date | null;
  passwordResetHistory?: WorkforceSecurityEvent[];
  deviceHistory?: WorkforceSecurityEvent[];
  suspiciousActivities?: WorkforceSecurityEvent[];
  actions?: ReactNode;
  className?: string;
}

export function WorkforceSecurityPanel({
  title,
  subtitle,
  accountStatus,
  online = false,
  lastLoginAt,
  passwordResetHistory = [],
  deviceHistory = [],
  suspiciousActivities = [],
  actions,
  className = '',
}: WorkforceSecurityPanelProps) {
  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white p-5 ${className}`}>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h3 className="text-base font-bold text-zinc-900">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-zinc-500">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Account Status</p>
          <div className="mt-2 flex items-center gap-2">
            <WorkforceStatusBadge status={accountStatus} online={online} />
          </div>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Last Login</p>
          <p className="mt-2 text-sm font-semibold text-zinc-900">{formatDateTime(lastLoginAt)}</p>
          <p className="mt-1 text-xs text-zinc-500">{formatRelativeTime(lastLoginAt)}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Password Resets</p>
          <p className="mt-2 text-sm font-semibold text-zinc-900">{passwordResetHistory.length}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Suspicious Signals</p>
          <p className="mt-2 text-sm font-semibold text-zinc-900">{suspiciousActivities.length}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-zinc-500" />
            <h4 className="text-sm font-bold text-zinc-900">Password Reset History</h4>
          </div>
          <div className="mt-3 space-y-2">
            {passwordResetHistory.length === 0 ? <p className="text-sm text-zinc-400">No reset events recorded.</p> : passwordResetHistory.map((event) => (
              <div key={event.id} className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs">
                <p className="text-sm font-semibold text-zinc-900">{event.label}</p>
                {event.description ? <p className="text-xs text-zinc-500">{event.description}</p> : null}
                <p className="mt-1 text-xs text-zinc-400">{formatDateTime(event.timestamp)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-zinc-500" />
            <h4 className="text-sm font-bold text-zinc-900">Device History</h4>
          </div>
          <div className="mt-3 space-y-2">
            {deviceHistory.length === 0 ? <p className="text-sm text-zinc-400">No device history available.</p> : deviceHistory.map((event) => (
              <div key={event.id} className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs">
                <p className="text-sm font-semibold text-zinc-900">{event.label}</p>
                {event.description ? <p className="text-xs text-zinc-500">{event.description}</p> : null}
                <p className="mt-1 text-xs text-zinc-400">{formatDateTime(event.timestamp)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-zinc-500" />
            <h4 className="text-sm font-bold text-zinc-900">Suspicious Activity</h4>
          </div>
          <div className="mt-3 space-y-2">
            {suspiciousActivities.length === 0 ? <p className="text-sm text-zinc-400">No suspicious events detected.</p> : suspiciousActivities.map((event) => (
              <div key={event.id} className="rounded-xl border border-zinc-200 bg-white p-3 shadow-2xs">
                <p className="text-sm font-semibold text-zinc-900">{event.label}</p>
                {event.description ? <p className="text-xs text-zinc-500">{event.description}</p> : null}
                <p className="mt-1 text-xs text-zinc-400">{formatDateTime(event.timestamp)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
