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
    <article className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-5 shadow-lg shadow-slate-950/20 transition hover:border-slate-600/60 hover:bg-slate-800/60">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100">{fullName}</h3>
          <p className="mt-1 text-xs text-slate-500">{employeeId}</p>
        </div>
        <DeliveryStatusBadge status={status} online={status === 'active' || status === 'on_delivery'} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-slate-900/40 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Current Assignment</p>
          <p className="mt-1 line-clamp-2 text-slate-100">{currentAssignment || 'No active assignment'}</p>
        </div>
        <div className="rounded-xl bg-slate-900/40 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Last Active</p>
          <p className="mt-1 text-slate-100">{formatRelativeTime(lastActiveAt)}</p>
        </div>
        <div className="rounded-xl bg-slate-900/40 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Active Duration</p>
          <p className="mt-1 text-slate-100">{activeDuration || 'N/A'}</p>
        </div>
        <div className="rounded-xl bg-slate-900/40 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Location</p>
          <p className="mt-1 text-slate-100">{[city, state].filter(Boolean).join(', ') || 'N/A'}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {assignedRegions.slice(0, 3).map((region) => (
          <span key={region} className="rounded-full border border-slate-600/60 bg-slate-900/40 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
            {region}
          </span>
        ))}
        {assignedRegions.length > 3 ? (
          <span className="rounded-full border border-slate-600/60 bg-slate-900/40 px-2.5 py-1 text-[11px] font-semibold text-slate-400">
            +{assignedRegions.length - 3}
          </span>
        ) : null}
      </div>

      {recentActivity ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-700/40 bg-slate-900/40 px-3 py-2 text-sm text-slate-300">
          <UserCheck className="h-4 w-4 text-slate-500" />
          <span>{recentActivity}</span>
        </div>
      ) : null}

      {metricBadges.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {metricBadges.map((metric) => (
            <div key={metric.label} className="rounded-xl border border-slate-700/40 bg-slate-900/40 px-3 py-2">
              <p className="text-[10px] uppercase tracking-wide text-slate-500">{metric.label}</p>
              <p className="mt-1 text-sm font-semibold text-slate-100">{metric.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {actions ? <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-700/40 pt-4">{actions}</div> : null}
    </article>
  );
}
