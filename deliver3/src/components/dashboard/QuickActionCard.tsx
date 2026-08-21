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
    <Card className="flex flex-col gap-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-slate-900">{title}</p>
          <p className="mt-1.5 text-xs font-medium text-slate-600">{description}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-slate-900">{icon}</div>
      </div>
      {action ? <div>{action}</div> : null}
    </Card>
  );
}
