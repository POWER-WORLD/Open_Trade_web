"use client";

import Link from "next/link";
import { memo, useCallback, useMemo, useRef } from "react";
import type { ActiveTab, ViewType } from "@/types/navigation";
import { AppIcon } from "@/components/ui/AppIcon";

export interface NavbarRowThreeProps {
  activeTab: ActiveTab | null;
  onViewChange: (value: ViewType) => void;
  onFeaturedClick?: () => void;
  onDealsClick?: () => void;
  onNewClick?: () => void;
}

interface NavTabItem {
  id: string;
  tabKey: ActiveTab;
  href: string;
  label: string;
  icon: string;
  iconColor?: string;
  onSelect: () => void;
}

const getButtonClass = (isActive: boolean) =>
  `flex flex-shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-bold transition-colors duration-150 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
    isActive
      ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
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
        href: "/shops",
        label: "All Shops",
        icon: "fa-solid fa-store",
        onSelect: () => onViewChange("shops"),
      },
      {
        id: "view-products",
        tabKey: "products",
        href: "/products",
        label: "All Products",
        icon: "fa-solid fa-boxes-stacked",
        onSelect: () => onViewChange("products"),
      },
      {
        id: "view-service-providers",
        tabKey: "serviceProviders",
        href: "/providers",
        label: "All Service Providers",
        icon: "fa-solid fa-briefcase",
        onSelect: () => onViewChange("serviceProviders"),
      },
      {
        id: "view-all-services",
        tabKey: "allServices",
        href: "/services",
        label: "All Services",
        icon: "fa-solid fa-list-check",
        onSelect: () => onViewChange("allServices"),
      },
    ],
    [onViewChange],
  );

  const highlightItems: NavTabItem[] = useMemo(
    () => [
      {
        id: "view-featured",
        tabKey: "featured",
        href: "/featured",
        label: "Featured",
        icon: "fa-solid fa-star",
        iconColor: "text-amber-500",
        onSelect: () => onFeaturedClick?.(),
      },
      {
        id: "view-deals",
        tabKey: "deals",
        href: "/deals",
        label: "Deals",
        icon: "fa-solid fa-tags",
        iconColor: "text-rose-500",
        onSelect: () => onDealsClick?.(),
      },
      {
        id: "view-new",
        tabKey: "new",
        href: "/new",
        label: "New",
        icon: "fa-solid fa-sparkles",
        iconColor: "text-amber-500",
        onSelect: () => onNewClick?.(),
      },
    ],
    [onDealsClick, onFeaturedClick, onNewClick],
  );

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;

    const focusables = Array.from(
      containerRef.current?.querySelectorAll<HTMLElement>("a, button") ?? [],
    );
    const currentIndex = focusables.indexOf(document.activeElement as HTMLElement);
    if (currentIndex === -1) return;

    e.preventDefault();
    if (e.key === "ArrowRight") {
      const nextIndex = (currentIndex + 1) % focusables.length;
      focusables[nextIndex]?.focus();
    } else if (e.key === "ArrowLeft") {
      const prevIndex = (currentIndex - 1 + focusables.length) % focusables.length;
      focusables[prevIndex]?.focus();
    }
  }, []);

  return (
    <nav
      id="navbar-row-3"
      aria-label="Marketplace view tabs"
      className="relative z-20 bg-white/95 backdrop-blur-md py-1.5 text-slate-800 border-b border-gray-200/80 shadow-xs md:py-2"
    >
      <div
        ref={containerRef}
        onKeyDown={handleKeyDown}
        className="hide-scrollbar mx-auto flex max-w-[1920px] items-center gap-2 overflow-x-auto whitespace-nowrap px-3 md:px-4 lg:px-5 xl:px-6"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.tabKey;
          return (
            <Link
              key={item.id}
              id={item.id}
              href={item.href}
              onClick={item.onSelect}
              aria-current={isActive ? "page" : undefined}
              className={getButtonClass(isActive)}
            >
              <AppIcon
                name={`${item.icon} ${isActive ? "text-slate-950" : "text-slate-500"}`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="hidden lg:flex flex-1" aria-hidden="true" />

        {highlightItems.map((item) => {
          const isActive = activeTab === item.tabKey;
          return (
            <Link
              key={item.id}
              id={item.id}
              href={item.href}
              onClick={item.onSelect}
              aria-current={isActive ? "page" : undefined}
              className={getButtonClass(isActive)}
            >
              <AppIcon
                name={`${item.icon} ${isActive ? "text-slate-950" : item.iconColor}`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
});
