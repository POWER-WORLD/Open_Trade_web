import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export function Input({ className, hasError, ...props }: InputProps) {
  return (
    <input
      suppressHydrationWarning
      className={cn(
        "w-full rounded-2xl border bg-[color:var(--color-ops-800)] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-400 shadow-inner focus:border-[color:var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[color:var(--color-brand)]/20",
        hasError ? "border-[color:var(--color-danger)]" : "border-[color:var(--color-border)]",
        className
      )}
      {...props}
    />
  );
}
