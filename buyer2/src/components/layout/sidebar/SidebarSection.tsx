"use client";

import type { ReactNode } from "react";
import { useState } from "react";

type SidebarSectionProps = {
  title: string;
  icon?: string;
  children: ReactNode;
  defaultOpen?: boolean;
};

export function SidebarSection({ title, icon, children, defaultOpen = true }: SidebarSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-gray-100 first:border-t-0 pt-2.5 first:pt-0">
      <button
        type="button"
        onClick={() => setOpen((curr) => !curr)}
        className="w-full flex items-center justify-between mb-2 group select-none"
      >
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider group-hover:text-indigo-600 transition-colors duration-150">
          {icon && <i className={`${icon} text-[9px]`} />}
          {title}
        </span>
        <i className={`fa-solid fa-chevron-down text-[10px] text-gray-400 transition-transform duration-200 ${open ? "rotate-0" : "-rotate-90"}`} />
      </button>

      <div className="overflow-hidden transition-all duration-300 ease-in-out" style={{ maxHeight: open ? "9999px" : "0px", opacity: open ? 1 : 0 }}>
        {children}
      </div>
    </div>
  );
}
