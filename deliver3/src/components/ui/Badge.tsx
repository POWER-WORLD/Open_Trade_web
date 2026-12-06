import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "default" | "success" | "warning" | "danger" | "info";

const toneStyles: Record<BadgeTone, string> = {
  default: "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 border border-amber-500/80 shadow-2xs",
  success: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  warning: "bg-amber-100 text-amber-900 border border-amber-300",
  danger: "bg-rose-50 text-rose-800 border border-rose-200 font-extrabold",
  info: "bg-amber-50 text-amber-800 border border-amber-200"
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ className, tone = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider",
        toneStyles[tone],
        className
      )}
      {...props}
    />
  );
}
