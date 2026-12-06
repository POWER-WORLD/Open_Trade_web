"use client";

import { Activity } from "lucide-react";

interface TaskStatusIndicatorProps {
  activeCount: number;
  label: string;
}

export default function TaskStatusIndicator({ activeCount, label }: TaskStatusIndicatorProps) {
  return (
    <div className="hidden items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2 text-xs font-bold text-amber-900 sm:flex">
      <Activity className="h-4 w-4 text-amber-600" aria-hidden="true" />
      <span>
        {activeCount} {label}
      </span>
    </div>
  );
}
