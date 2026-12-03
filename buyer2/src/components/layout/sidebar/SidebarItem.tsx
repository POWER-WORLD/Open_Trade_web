"use client";

import { memo, type ReactNode } from "react";

export interface SidebarItemProps {
  children: ReactNode;
  active?: boolean;
  interactive?: boolean;
  className?: string;
  onClick?: () => void;
  role?: string;
  ariaLabel?: string;
}

export const SidebarItem = memo(function SidebarItem({
  children,
  active = false,
  interactive = true,
  className = "",
  onClick,
  role,
  ariaLabel,
}: SidebarItemProps) {
  const classes = `px-2 py-1.5 rounded-xl transition-all duration-200 ${
    interactive
      ? "hover:bg-amber-50/70 hover:text-amber-950 cursor-pointer"
      : ""
  } ${
    active
      ? "bg-amber-50 text-amber-950 font-semibold border-l-2 border-amber-500 shadow-2xs"
      : "text-slate-700"
  } ${className}`.trim();

  if (onClick) {
    return (
      <button
        type="button"
        role={role}
        aria-label={ariaLabel}
        onClick={onClick}
        className={`w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${classes}`}
      >
        {children}
      </button>
    );
  }

  return (
    <div role={role} className={classes}>
      {children}
    </div>
  );
});
