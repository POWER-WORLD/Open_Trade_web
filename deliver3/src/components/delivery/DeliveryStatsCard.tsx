import type { ReactNode } from "react";

import { Card } from "@/components/ui/Card";

interface DeliveryStatsCardProps {
  label: string;
  value: string;
  helper?: string;
  icon?: ReactNode;
}

export function DeliveryStatsCard({ label, value, helper, icon }: DeliveryStatsCardProps) {
  return (
    <Card className="flex items-center justify-between gap-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-extrabold text-slate-900">{value}</p>
        {helper ? <p className="mt-1 text-xs font-medium text-slate-600">{helper}</p> : null}
      </div>
      {icon ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-slate-900">
          {icon}
        </div>
      ) : null}
    </Card>
  );
}
