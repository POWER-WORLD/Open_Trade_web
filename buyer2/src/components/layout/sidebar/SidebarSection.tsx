"use client";

import { memo, type ReactNode } from "react";
import { useId, useState } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

export interface SidebarSectionProps {
  title: string;
  icon?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export const SidebarSection = memo(function SidebarSection({
  title,
  icon,
  children,
  defaultOpen = true,
}: SidebarSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const rawId = useId();
  const headerId = `sidebar-header-${rawId.replace(/[^a-zA-Z0-9-_]/g, "")}`;
  const panelId = `sidebar-panel-${rawId.replace(/[^a-zA-Z0-9-_]/g, "")}`;

  return (
    <div className="border-t border-gray-100 first:border-t-0 pt-2.5 first:pt-0">
      <button
        type="button"
        id={headerId}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((curr) => !curr)}
        className="w-full flex items-center justify-between mb-2 group select-none rounded-lg p-1 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer"
      >
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider group-hover:text-amber-600 transition-colors duration-150">
          {icon && <AppIcon name={`${icon} text-[9px]`} aria-hidden="true" />}
          <span>{title}</span>
        </span>
        <AppIcon
          name={`fa-solid fa-chevron-down text-[10px] text-gray-400 transition-transform duration-200 ${
            open ? "rotate-0 text-amber-500" : "-rotate-90"
          }`}
          aria-hidden="true" />
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={headerId}
        hidden={!open}
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          open ? "max-h-[9999px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        {children}
      </div>
    </div>
  );
});
