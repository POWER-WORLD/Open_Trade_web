"use client";

import { memo, type ReactNode } from "react";

export interface SidebarItemProps {
  children: ReactNode;
  active?: boolean;
  interactive?: boolean;
  className?: string;
  onClick?: () => void;
  role?: string;
}

export const SidebarItem = memo(function SidebarItem({
  children,
  active = false,
  interactive = true,
  className = "",
  onClick,
  role,
}: SidebarItemProps) {
  return (
    <div
      role={role}
      onClick={onClick}
      className={`px-2 py-1.5 rounded-xl transition-all duration-200 ${
        interactive
          ? "hover:bg-amber-50/70 hover:text-amber-950 cursor-pointer"
          : ""
      } ${
        active
          ? "bg-amber-50 text-amber-950 font-semibold border-l-2 border-amber-500 shadow-2xs"
          : "text-slate-700"
      } ${className}`}
    >
      {children}
    </div>
  );
});
