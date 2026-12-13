"use client";

import { Check, CircleDot } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

export interface StageDefinition {
  status: string;
  label: string;
}

interface TimelineEntry {
  status: string;
  timestamp?: string | null;
  completed?: boolean;
}

interface TaskStageStepperProps {
  title: string;
  stages: StageDefinition[];
  currentStatus: string;
  timeline?: TimelineEntry[];
}

export function TaskStageStepper({
  title,
  stages,
  currentStatus,
  timeline = [],
}: TaskStageStepperProps) {
  const normalizedCurrent =
    currentStatus === "service_started"
      ? "in_progress"
      : currentStatus === "reached_location" &&
          !stages.some((stage) => stage.status === "reached_location")
        ? "on_the_way"
        : currentStatus;

  const activeIndex = stages.findIndex((stage) => stage.status === normalizedCurrent);

  const timelineMap = new Map<string, TimelineEntry>();
  for (const step of timeline) {
    timelineMap.set(step.status, step);
  }

  return (
    <Card className="space-y-4 border border-slate-200 bg-white p-5 rounded-3xl shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
          {stages.find((s) => s.status === normalizedCurrent)?.label ?? currentStatus.replace(/_/g, " ")}
        </span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {stages.map((stage, index) => {
          const timelineEntry = timelineMap.get(stage.status);
          const isCompleted =
            Boolean(timelineEntry?.completed) ||
            (activeIndex >= 0 && index < activeIndex) ||
            (normalizedCurrent === "delivered" || normalizedCurrent === "completed");
          const isCurrent = stage.status === normalizedCurrent && !isCompleted;

          return (
            <div
              key={stage.status}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-3 transition-colors",
                isCompleted
                  ? "border-emerald-200 bg-emerald-50/70"
                  : isCurrent
                    ? "border-amber-300 bg-amber-50/80 ring-1 ring-amber-300/60"
                    : "border-slate-200 bg-slate-50/60"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Step {index + 1}
                </span>
                {isCompleted ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                ) : isCurrent ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-slate-950">
                    <CircleDot className="h-3 w-3" />
                  </span>
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                )}
              </div>

              <p
                className={cn(
                  "mt-2 text-xs font-bold leading-snug",
                  isCompleted
                    ? "text-emerald-950"
                    : isCurrent
                      ? "text-amber-950"
                      : "text-slate-500"
                )}
              >
                {stage.label}
              </p>
              {timelineEntry?.timestamp ? (
                <p className="mt-1 text-[10px] text-slate-500 truncate">{timelineEntry.timestamp}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
