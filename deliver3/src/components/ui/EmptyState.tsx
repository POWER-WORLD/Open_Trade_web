import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-dashed border-amber-300/80 bg-amber-50/40 px-6 py-10 text-center",
        className
      )}
    >
      <p className="text-lg font-bold text-slate-900">{title}</p>
      <p className="mt-1.5 text-sm font-medium text-slate-600 max-w-md mx-auto">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
