"use client";

import { Activity } from "lucide-react";

interface TaskStatusIndicatorProps {
  activeCount: number;
  label: string;
}

export default function TaskStatusIndicator({ activeCount, label }: TaskStatusIndicatorProps) {
  return (
    <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 sm:flex">
      <Activity className="h-4 w-4 text-slate-900" />
      {activeCount} {label}
    </div>
  );
}
