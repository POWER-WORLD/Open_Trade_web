'use client';

import { ReactNode } from 'react';
import { UserCheck } from 'lucide-react';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';
import { formatRelativeTime } from '@/lib/deliveryAdmin';

interface AgentMonitoringCardProps {
  employeeId: string;
  fullName: string;
  status: string;
  city?: string;
  state?: string;
  assignedRegions?: string[];
  currentAssignment?: string;
  lastActiveAt?: string | Date | null;
  activeDuration?: string;
  recentActivity?: string;
  metricBadges?: Array<{ label: string; value: string | number }>;
  actions?: ReactNode;
}

export function AgentMonitoringCard({
  employeeId,
  fullName,
  status,
  city,
  state,
  assignedRegions = [],
  currentAssignment,
  lastActiveAt,
  activeDuration,
  recentActivity,
  metricBadges = [],
  actions,
}: AgentMonitoringCardProps) {
  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs transition hover:border-zinc-300">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-900">{fullName}</h3>
          <p className="mt-1 text-xs text-zinc-400">{employeeId}</p>
        </div>
        <DeliveryStatusBadge status={status} online={status === 'active' || status === 'on_delivery'} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Current Assignment</p>
          <p className="mt-1 line-clamp-2 text-zinc-900 font-medium">{currentAssignment || 'No active assignment'}</p>
        </div>
        <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Last Active</p>
          <p className="mt-1 text-zinc-900 font-medium">{formatRelativeTime(lastActiveAt)}</p>
        </div>
        <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Active Duration</p>
          <p className="mt-1 text-zinc-900 font-medium">{activeDuration || 'N/A'}</p>
        </div>
        <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Location</p>
          <p className="mt-1 text-zinc-900 font-medium">{[city, state].filter(Boolean).join(', ') || 'N/A'}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {assignedRegions.slice(0, 3).map((region) => (
          <span key={region} className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
            {region}
          </span>
        ))}
        {assignedRegions.length > 3 ? (
          <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-500">
            +{assignedRegions.length - 3}
          </span>
        ) : null}
      </div>

      {recentActivity ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
          <UserCheck className="h-4 w-4 text-zinc-500" />
          <span>{recentActivity}</span>
        </div>
      ) : null}

      {metricBadges.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {metricBadges.map((metric) => (
            <div key={metric.label} className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">{metric.label}</p>
              <p className="mt-1 text-sm font-semibold text-zinc-900">{metric.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {actions ? <div className="mt-4 flex items-center justify-end gap-2 border-t border-zinc-200 pt-4">{actions}</div> : null}
    </article>
  );
}
