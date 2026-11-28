"use client";

import { memo } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

export interface SidebarToggleProps {
  label?: string;
  onClick: () => void;
  isOpen?: boolean;
  ariaControls?: string;
  badgeCount?: number;
  buttonRef?: React.RefObject<HTMLButtonElement | null>;
}

export const SidebarToggle = memo(function SidebarToggle({
  label = "Filters",
  onClick,
  isOpen = false,
  ariaControls = "mobile-filters-drawer",
  badgeCount,
  buttonRef,
}: SidebarToggleProps) {
  return (
    <button
      ref={buttonRef}
      onClick={onClick}
      type="button"
      aria-expanded={isOpen}
      aria-controls={ariaControls}
      aria-haspopup="dialog"
      aria-label={`Open ${label}`}
      className="lg:hidden inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-2 text-xs sm:text-sm font-bold text-amber-950 transition-all hover:bg-amber-100 hover:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 active:scale-95 cursor-pointer shadow-2xs"
    >
      <AppIcon name="sliders" className="text-amber-600 text-xs sm:text-sm" aria-hidden="true" />
      <span>{label}</span>
      {typeof badgeCount === "number" && badgeCount > 0 && (
        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-1 text-[10px] font-black text-slate-950 shadow-2xs">
          {badgeCount}
        </span>
      )}
    </button>
  );
});
