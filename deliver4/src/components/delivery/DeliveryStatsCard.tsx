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
    <Card className="flex items-center justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-slate-400">{label}</p>
        <p className="mt-2 text-2xl font-semibold text-slate-100">{value}</p>
        {helper ? <p className="mt-1 text-xs text-slate-400">{helper}</p> : null}
      </div>
      {icon ? (
        <div className="rounded-2xl bg-[color:var(--color-brand)]/15 p-3 text-[color:var(--color-brand)]">
          {icon}
        </div>
      ) : null}
    </Card>
  );
}
