import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "default" | "success" | "warning" | "danger" | "info";

const toneStyles: Record<BadgeTone, string> = {
  default: "bg-slate-900 text-white border border-slate-900",
  success: "bg-slate-900 text-white border border-slate-900",
  warning: "bg-slate-100 text-slate-800 border border-slate-300",
  danger: "bg-black text-white border border-black font-extrabold",
  info: "bg-slate-100 text-slate-800 border border-slate-300"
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
