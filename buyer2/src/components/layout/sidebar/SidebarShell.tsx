"use client";

import { memo, type ReactNode, useRef } from "react";

import { SidebarHeader } from "@/components/layout/sidebar/SidebarHeader";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useSwipeDismiss } from "@/hooks/useSwipeDismiss";

export interface SidebarShellProps {
  children?: ReactNode;
  title?: string;
  icon?: string;
  mobileOpen?: boolean;
  onClose?: () => void;
  headerRight?: ReactNode;
  variant?: "plain" | "panel";
  stickyTopClassName?: string;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

export const SidebarShell = memo(function SidebarShell({
  children,
  title = "Filters",
  icon = "fa-solid fa-sliders",
  mobileOpen = false,
  onClose,
  headerRight,
  variant = "plain",
  stickyTopClassName = "top-[calc(var(--navbar-sidebar-top,var(--navbar-row4-top,108px))+12px)]",
  triggerRef,
}: SidebarShellProps) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Focus trap for mobile drawer
  useFocusTrap<HTMLDivElement>({
    isOpen: variant === "panel" && mobileOpen,
    onClose,
    containerRef: drawerRef,
    initialFocusRef: closeButtonRef,
    returnFocusRef: triggerRef,
    lockScroll: true,
    closeOnEscape: true,
  });

  // Swipe left to dismiss mobile filter drawer
  useSwipeDismiss<HTMLDivElement>({
    isOpen: variant === "panel" && mobileOpen,
    onDismiss: () => onClose?.(),
    elementRef: drawerRef,
    direction: "left",
    threshold: 60,
  });

  if (variant === "plain") {
    return (
      <aside
        aria-label={title}
        role="complementary"
        className="hidden lg:col-span-2 lg:block"
      >
        {children ?? (
          <div className="h-96 rounded-2xl border border-dashed border-slate-300 bg-slate-50" />
        )}
      </aside>
    );
  }

  return (
    <>
      {/* Mobile Drawer Overlay */}
      <div
        id="mobile-filters-overlay"
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-[70] lg:hidden transition-all duration-300 ${
          mobileOpen
            ? "opacity-100 visible pointer-events-auto"
            : "opacity-0 invisible pointer-events-none"
        }`}
      >
        {/* Backdrop */}
        <div
          className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Drawer Container */}
        <div
          ref={drawerRef}
          id="mobile-filters-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          tabIndex={-1}
          className={`absolute left-0 top-0 h-full w-[84%] max-w-[20rem] bg-white flex flex-col shadow-2xl transition-transform duration-300 ease-out focus:outline-none ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <SidebarHeader
            title={title}
            icon={icon}
            rightSlot={headerRight}
            onClose={onClose}
            closeButtonRef={closeButtonRef}
            mobile
          />
          <div className="flex-1 overflow-y-auto overscroll-contain p-3.5 space-y-3 scroll-smooth">
            {mobileOpen ? children : null}
          </div>
        </div>
      </div>

      {/* Desktop Sticky Sidebar */}
      <aside
        aria-label={title}
        role="complementary"
        className={`hidden lg:col-span-2 lg:flex flex-col self-start w-full sticky ${stickyTopClassName} max-h-[calc(100vh-var(--navbar-sidebar-top,var(--navbar-row4-top,108px))-24px)]`}
      >
        <div className="flex flex-col h-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <SidebarHeader title={title} icon={icon} rightSlot={headerRight} />
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2.5 scroll-smooth scrollbar-thin">
            {children}
          </div>
        </div>
      </aside>
    </>
  );
});
