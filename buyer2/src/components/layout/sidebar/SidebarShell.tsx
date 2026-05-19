"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

import { SidebarHeader } from "@/components/layout/sidebar/SidebarHeader";

type SidebarShellProps = {
  children?: ReactNode;
  title?: string;
  icon?: string;
  mobileOpen?: boolean;
  onClose?: () => void;
  headerRight?: ReactNode;
  variant?: "plain" | "panel";
  stickyTopClassName?: string;
};

export function SidebarShell({
  children,
  title = "Filters",
  icon = "fa-solid fa-sliders",
  mobileOpen = false,
  onClose,
  headerRight,
  variant = "plain",
  stickyTopClassName = "top-[170px]",
}: SidebarShellProps) {
  useEffect(() => {
    if (variant !== "panel") {
      return;
    }

    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen, variant]);

  if (variant === "plain") {
    return <aside className="hidden lg:col-span-2 lg:block">{children ?? <div className="h-96 rounded-lg border border-dashed border-slate-300 bg-slate-50" />}</aside>;
  }

  return (
    <>
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-[60] lg:hidden transition-opacity duration-300 ${mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
      >
        <button className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} type="button" aria-label="Close filters backdrop" />

        <div
          className={`absolute left-0 top-0 h-full w-4/5 max-w-[17rem] bg-white flex flex-col shadow-2xl transform transition-transform duration-300 ease-in-out ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
        >
          <SidebarHeader title={title} icon={icon} rightSlot={headerRight} onClose={onClose} mobile />
          <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-2.5">{children}</div>
        </div>
      </div>

      <aside className={`hidden lg:col-span-2 lg:flex flex-col self-start w-full sticky ${stickyTopClassName} h-[calc(100vh-170px)]`}>
        <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <SidebarHeader title={title} icon={icon} rightSlot={headerRight} />
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2.5 scroll-smooth">{children}</div>
        </div>
      </aside>
    </>
  );
}
