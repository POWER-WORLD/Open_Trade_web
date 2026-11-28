"use client";

import { memo, type ReactNode } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

export interface SidebarHeaderProps {
  title: string;
  icon?: string;
  rightSlot?: ReactNode;
  onClose?: () => void;
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>;
  mobile?: boolean;
}

export const SidebarHeader = memo(function SidebarHeader({
  title,
  icon = "fa-solid fa-sliders",
  rightSlot,
  onClose,
  closeButtonRef,
  mobile = false,
}: SidebarHeaderProps) {
  return (
    <div className="flex items-center justify-between px-3.5 py-3 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shrink-0 shadow-2xs">
      <h3 className="font-extrabold text-xs sm:text-sm flex items-center gap-2 select-none tracking-tight">
        <AppIcon name={icon} aria-hidden="true" />
        <span>{title}</span>
      </h3>
      <div className="flex items-center gap-2">
        {rightSlot && <div className="text-slate-900 text-xs font-bold">{rightSlot}</div>}
        {mobile && onClose && (
          <button
            ref={closeButtonRef}
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-black/10 text-slate-950 transition-colors hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 active:scale-95 cursor-pointer"
            aria-label={`Close ${title}`}
            type="button"
          >
            <AppIcon name="xmark" className="text-sm" />
          </button>
        )}
      </div>
    </div>
  );
});
