"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { NavbarRowFour } from "@/components/layout/navbar/NavbarRowFour";
import { NavbarAsSidebar } from "@/components/layout/navbar/NavbarAsSidebar";
import { NavbarRowThree } from "@/components/layout/navbar/NavbarRowThree";
import { NavbarRowTwo } from "@/components/layout/navbar/NavbarRowTwo";
import { useMarketplaceCategories } from "@/store/marketplaceCategoriesContext";

import type { ActiveTab, ViewType } from "@/types/navigation";

export interface NavbarShellProps {
  viewType?: ViewType;
  setViewType?: (value: ViewType) => void;
}

function isViewType(tab: ActiveTab | null | undefined): tab is ViewType {
  return (
    tab === "shops" ||
    tab === "products" ||
    tab === "serviceProviders" ||
    tab === "allServices"
  );
}

function resolveRouteActiveTab(normalizedPath: string): ActiveTab | null {
  if (normalizedPath === "/featured") return "featured";
  if (normalizedPath === "/deals") return "deals";
  if (normalizedPath === "/new") return "new";

  if (/^\/shop\/[^/]+\/[^/]+$/.test(normalizedPath)) {
    return "products";
  }
  if (normalizedPath === "/products" || normalizedPath.startsWith("/product/")) {
    return "products";
  }
  if (normalizedPath === "/services" || normalizedPath.startsWith("/service/")) {
    return "allServices";
  }
  if (normalizedPath === "/providers" || normalizedPath.startsWith("/provider/")) {
    return "serviceProviders";
  }
  if (normalizedPath === "/shops" || normalizedPath.startsWith("/shop/") || normalizedPath === "/") {
    return "shops";
  }

  return null;
}

export const NavbarShell = memo(function NavbarShell({
  viewType: propsViewType,
  setViewType: propsSetViewType,
}: NavbarShellProps) {
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const [pendingTabState, setPendingTabState] = useState<{
    tab: ActiveTab;
    fromPath: string;
  } | null>(null);

  const headerRef = useRef<HTMLElement | null>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const {
    setSelectedSection,
    selectedNavbarCategories,
    setSelectedNavbarCategoriesValue,
    activeView,
  } = useMarketplaceCategories();
  const pathname = usePathname();
  const normalizedPath = pathname ? pathname.replace(/\/+$/, "") || "/" : "";

  const routeActiveTab = resolveRouteActiveTab(normalizedPath);
  const pendingTab =
    pendingTabState && pendingTabState.fromPath === normalizedPath
      ? pendingTabState.tab
      : null;

  const activeTab: ActiveTab | null =
    propsViewType ?? pendingTab ?? routeActiveTab;

  const effectiveViewType: ViewType = isViewType(activeTab)
    ? activeTab
    : isViewType(routeActiveTab)
    ? routeActiveTab
    : "shops";

  const isDefaultMarketplaceView = activeView === "default";
  const showNavbarRowFour =
    isDefaultMarketplaceView &&
    (normalizedPath === "/" ||
      normalizedPath === "/shops" ||
      normalizedPath === "/products" ||
      normalizedPath === "/providers" ||
      normalizedPath === "/services");

  const isMobileMenuOpen = mobileMenuPath === normalizedPath;

  useEffect(() => {
    if (!pathname) {
      return;
    }

    if (/^\/shop\/[^/]+\/[^/]+$/.test(normalizedPath) || normalizedPath === "/products" || normalizedPath.startsWith("/product/")) {
      setSelectedSection("products");
      return;
    }

    if (normalizedPath === "/services" || normalizedPath.startsWith("/service/")) {
      setSelectedSection("services");
      return;
    }

    if (normalizedPath === "/providers" || normalizedPath.startsWith("/provider/")) {
      setSelectedSection("providers");
      return;
    }

    if (normalizedPath === "/shops" || normalizedPath.startsWith("/shop/") || normalizedPath === "/") {
      setSelectedSection("shops");
    }
  }, [normalizedPath, pathname, setSelectedSection]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const root = document.documentElement;
    const header = headerRef.current;
    const rowTwo = document.getElementById("navbar-row-2");
    const rowThree = document.getElementById("navbar-row-3");

    if (!header || !rowTwo || !rowThree) {
      return;
    }

    const updateNavbarOffsets = () => {
      const headerHeight = header.getBoundingClientRect().height;
      const rowTwoHeight = rowTwo.getBoundingClientRect().height;
      const rowThreeHeight = rowThree.getBoundingClientRect().height;
      const rowThreeTop = Math.max(0, rowTwoHeight - 1);
      const rowFourTop = Math.max(0, rowTwoHeight + rowThreeHeight - 2);

      root.style.setProperty("--navbar-row2-height", `${rowTwoHeight}px`);
      root.style.setProperty("--navbar-row3-height", `${rowThreeHeight}px`);
      root.style.setProperty("--navbar-row3-top", `${rowThreeTop}px`);
      root.style.setProperty("--navbar-row4-top", `${rowFourTop}px`);
      root.style.setProperty("--navbar-sidebar-top", `${Math.max(0, headerHeight)}px`);
    };

    updateNavbarOffsets();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateNavbarOffsets) : null;
    resizeObserver?.observe(header);
    resizeObserver?.observe(rowTwo);
    resizeObserver?.observe(rowThree);
    window.addEventListener("resize", updateNavbarOffsets);

    return () => {
      window.removeEventListener("resize", updateNavbarOffsets);
      resizeObserver?.disconnect();
    };
  }, [pathname, showNavbarRowFour]);

  const handleOpenMobileMenu = useCallback(() => {
    setMobileMenuPath(normalizedPath);
  }, [normalizedPath]);

  const handleCloseMobileMenu = useCallback(() => {
    setMobileMenuPath(null);
  }, []);

  const handleViewChange = useCallback(
    (nextView: ViewType) => {
      propsSetViewType?.(nextView);
      setPendingTabState({ tab: nextView, fromPath: normalizedPath });

      if (nextView === "shops") {
        setSelectedSection("shops");
        return;
      }

      if (nextView === "products") {
        setSelectedSection("products");
        return;
      }

      if (nextView === "serviceProviders") {
        setSelectedSection("providers");
        return;
      }

      setSelectedSection("services");
    },
    [normalizedPath, propsSetViewType, setSelectedSection],
  );

  const handleFeaturedClick = useCallback(() => {
    setPendingTabState({ tab: "featured", fromPath: normalizedPath });
  }, [normalizedPath]);

  const handleDealsClick = useCallback(() => {
    setPendingTabState({ tab: "deals", fromPath: normalizedPath });
  }, [normalizedPath]);

  const handleNewClick = useCallback(() => {
    setPendingTabState({ tab: "new", fromPath: normalizedPath });
  }, [normalizedPath]);

  const handleNavbarCategoriesChange = useCallback(
    (value: string) => {
      setSelectedNavbarCategoriesValue(effectiveViewType, value);
    },
    [effectiveViewType, setSelectedNavbarCategoriesValue],
  );

  return (
    <header ref={headerRef} role="banner" className="sticky top-0 z-50">
      <NavbarRowTwo
        onOpenMobileMenu={handleOpenMobileMenu}
        mobileMenuTriggerRef={mobileMenuTriggerRef}
        isMobileMenuOpen={isMobileMenuOpen}
      />
      <NavbarRowThree
        activeTab={activeTab}
        onViewChange={handleViewChange}
        onFeaturedClick={handleFeaturedClick}
        onDealsClick={handleDealsClick}
        onNewClick={handleNewClick}
      />
      {showNavbarRowFour ? (
        <NavbarRowFour
          viewType={effectiveViewType}
          activeCategoriesValue={selectedNavbarCategories[effectiveViewType]}
          onCategoriesChange={handleNavbarCategoriesChange}
        />
      ) : null}
      {isMobileMenuOpen ? (
        <NavbarAsSidebar
          isOpen={isMobileMenuOpen}
          onClose={handleCloseMobileMenu}
          triggerRef={mobileMenuTriggerRef}
        />
      ) : null}
    </header>
  );
});
