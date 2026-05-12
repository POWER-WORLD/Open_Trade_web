import type { ReactNode } from "react";

import { Card } from "@/components/ui/Card";

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  action?: ReactNode;
}

export function QuickActionCard({ title, description, icon, action }: QuickActionCardProps) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-100">{title}</p>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>
        <div className="rounded-2xl bg-[color:var(--color-ops-800)] p-2 text-slate-200">{icon}</div>
      </div>
      {action ? <div>{action}</div> : null}
    </Card>
  );
}
