"use client";

import { memo, useCallback, useMemo, useRef } from "react";
import type { ActiveTab, ViewType } from "@/types/navigation";
import { AppIcon } from "@/components/ui/AppIcon";

export interface NavbarRowThreeProps {
  activeTab: ActiveTab;
  onViewChange: (value: ViewType) => void;
  onFeaturedClick?: () => void;
  onDealsClick?: () => void;
  onNewClick?: () => void;
}

interface NavTabItem {
  id: string;
  tabKey: ActiveTab;
  label: string;
  icon: string;
  iconColor?: string;
  onClick: () => void;
}

const getButtonClass = (isActive: boolean) =>
  `flex flex-shrink-0 items-center space-x-2 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold transition-all select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 active:scale-95 ${
    isActive
      ? "border-transparent bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
      : "border-slate-200/90 bg-slate-50/80 text-slate-700 hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-950"
  }`;

export const NavbarRowThree = memo(function NavbarRowThree({
  activeTab,
  onViewChange,
  onFeaturedClick,
  onDealsClick,
  onNewClick,
}: NavbarRowThreeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const navItems: NavTabItem[] = useMemo(
    () => [
      {
        id: "view-shops",
        tabKey: "shops",
        label: "All Shops",
        icon: "fa-solid fa-store",
        onClick: () => onViewChange("shops"),
      },
      {
        id: "view-products",
        tabKey: "products",
        label: "All Products",
        icon: "fa-solid fa-boxes-stacked",
        onClick: () => onViewChange("products"),
      },
      {
        id: "view-service-providers",
        tabKey: "serviceProviders",
        label: "All Service Providers",
        icon: "fa-solid fa-briefcase",
        onClick: () => onViewChange("serviceProviders"),
      },
      {
        id: "view-all-services",
        tabKey: "allServices",
        label: "All Services",
        icon: "fa-solid fa-list-check",
        onClick: () => onViewChange("allServices"),
      },
    ],
    [onViewChange],
  );

  const highlightItems: NavTabItem[] = useMemo(
    () => [
      {
        id: "view-featured",
        tabKey: "featured",
        label: "Featured",
        icon: "fa-solid fa-star",
        iconColor: "text-amber-500",
        onClick: () => onFeaturedClick?.(),
      },
      {
        id: "view-deals",
        tabKey: "deals",
        label: "Deals",
        icon: "fa-solid fa-tags",
        iconColor: "text-rose-500",
        onClick: () => onDealsClick?.(),
      },
      {
        id: "view-new",
        tabKey: "new",
        label: "New",
        icon: "fa-solid fa-sparkles",
        iconColor: "text-amber-500",
        onClick: () => onNewClick?.(),
      },
    ],
    [onDealsClick, onFeaturedClick, onNewClick],
  );

  // Arrow key navigation between navigation buttons
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;

    const buttons = Array.from(
      containerRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []
    );
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (currentIndex === -1) return;

    e.preventDefault();
    if (e.key === "ArrowRight") {
      const nextIndex = (currentIndex + 1) % buttons.length;
      buttons[nextIndex]?.focus();
    } else if (e.key === "ArrowLeft") {
      const prevIndex = (currentIndex - 1 + buttons.length) % buttons.length;
      buttons[prevIndex]?.focus();
    }
  }, []);

  return (
    <nav
      id="navbar-row-3"
      role="navigation"
      aria-label="Marketplace view tabs"
      className="sticky top-[var(--navbar-row3-top)] z-40 bg-white/95 backdrop-blur-md py-1.5 text-slate-800 border-b border-gray-200/80 shadow-xs md:py-2"
    >
      <div
        ref={containerRef}
        onKeyDown={handleKeyDown}
        className="mx-auto flex max-w-[1920px] items-center space-x-2 overflow-x-auto whitespace-nowrap px-3 md:px-4 lg:px-5 xl:px-6 scrollbar-thin"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.tabKey;
          return (
            <button
              key={item.id}
              id={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={isActive ? "page" : undefined}
              aria-pressed={isActive}
              className={getButtonClass(isActive)}
            >
              <AppIcon name={item.icon} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="hidden lg:flex flex-1" aria-hidden="true" />

        {highlightItems.map((item) => {
          const isActive = activeTab === item.tabKey;
          return (
            <button
              key={item.id}
              id={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={isActive ? "page" : undefined}
              aria-pressed={isActive}
              className={getButtonClass(isActive)}
            >
              <AppIcon
                name={`${item.icon} ${isActive ? "text-slate-950" : item.iconColor}`}
                aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
