"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { NavbarRowFour } from "@/components/layout/navbar/NavbarRowFour";
import { NavbarAsSidebar } from "@/components/layout/navbar/NavbarAsSidebar";
import { NavbarRowThree } from "@/components/layout/navbar/NavbarRowThree";
import { NavbarRowTwo } from "@/components/layout/navbar/NavbarRowTwo";
import { useMarketplaceCategory } from "@/store/marketplaceCategoryContext";

import type { ActiveTab, ViewType } from "@/types/navigation";

export interface NavbarShellProps {
  viewType?: ViewType;
  setViewType?: (value: ViewType) => void;
}

export const NavbarShell = memo(function NavbarShell({ viewType: propsViewType, setViewType: propsSetViewType }: NavbarShellProps) {
  const [localViewType, setLocalViewType] = useState<ViewType>("shops");
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const { setSelectedCategory, selectedNavbarCategories, setSelectedNavbarCategory, activeView } = useMarketplaceCategory();
  const router = useRouter();
  const pathname = usePathname();
  const normalizedPath = pathname ? pathname.replace(/\/+$/, "") || "/" : "";
  const isDefaultMarketplaceView = activeView === "default";
  const showNavbarRowFour =
    isDefaultMarketplaceView &&
    (normalizedPath === "/" ||
      normalizedPath === "/shops" ||
      normalizedPath === "/products" ||
      normalizedPath === "/providers" ||
      normalizedPath === "/services");

  let routeViewType: ViewType | undefined;
  if (pathname?.startsWith("/product") || pathname?.startsWith("/products")) {
    routeViewType = "products";
  } else if (pathname?.startsWith("/service") || pathname?.startsWith("/services")) {
    routeViewType = "allServices";
  } else if (pathname?.startsWith("/provider") || pathname?.startsWith("/providers")) {
    routeViewType = "serviceProviders";
  } else if (pathname?.startsWith("/shop") || pathname?.startsWith("/shops") || pathname === "/") {
    routeViewType = "shops";
  }

  const viewType = propsViewType ?? routeViewType ?? localViewType;
  const setViewType = propsSetViewType ?? setLocalViewType;
  const activeTab: ActiveTab =
    normalizedPath === "/featured"
      ? "featured"
      : normalizedPath === "/deals"
      ? "deals"
      : normalizedPath === "/new"
      ? "new"
      : viewType;
  const isMobileMenuOpen = mobileMenuPath === normalizedPath;

  useEffect(() => {
    router.prefetch("/shops");
    router.prefetch("/products");
    router.prefetch("/services");
    router.prefetch("/providers");
    router.prefetch("/featured");
    router.prefetch("/deals");
    router.prefetch("/new");
  }, [router]);

  useEffect(() => {
    if (!pathname) {
      return;
    }

    if (pathname.startsWith("/product") || pathname.startsWith("/products")) {
      setSelectedCategory("products");
      return;
    }

    if (pathname.startsWith("/service") || pathname.startsWith("/services")) {
      setSelectedCategory("services");
      return;
    }

    if (pathname.startsWith("/provider") || pathname.startsWith("/providers")) {
      setSelectedCategory("providers");
      return;
    }

    if (pathname.startsWith("/shop") || pathname.startsWith("/shops") || pathname === "/") {
      setSelectedCategory("shops");
    }
  }, [pathname, setSelectedCategory]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const root = document.documentElement;
    const rowTwo = document.getElementById("navbar-row-2");
    const rowThree = document.getElementById("navbar-row-3");

    if (!rowTwo || !rowThree) {
      return;
    }

    const updateNavbarOffsets = () => {
      const rowTwoHeight = rowTwo.getBoundingClientRect().height;
      const rowThreeHeight = rowThree.getBoundingClientRect().height;
      const rowThreeTop = Math.max(0, rowTwoHeight - 1);
      const rowFourTop = Math.max(0, rowTwoHeight + rowThreeHeight - 2);

      root.style.setProperty("--navbar-row2-height", `${rowTwoHeight}px`);
      root.style.setProperty("--navbar-row3-height", `${rowThreeHeight}px`);
      root.style.setProperty("--navbar-row3-top", `${rowThreeTop}px`);
      root.style.setProperty("--navbar-row4-top", `${rowFourTop}px`);
    };

    updateNavbarOffsets();

    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateNavbarOffsets) : null;
    resizeObserver?.observe(rowTwo);
    resizeObserver?.observe(rowThree);
    window.addEventListener("resize", updateNavbarOffsets);

    return () => {
      window.removeEventListener("resize", updateNavbarOffsets);
      resizeObserver?.disconnect();
    };
  }, [pathname]);

  const handleOpenMobileMenu = useCallback(() => {
    setMobileMenuPath(normalizedPath);
  }, [normalizedPath]);

  const handleCloseMobileMenu = useCallback(() => {
    setMobileMenuPath(null);
  }, []);

  const handleViewChange = useCallback((nextView: ViewType) => {
    setViewType(nextView);

    if (nextView === "shops") {
      setSelectedCategory("shops");
      router.push("/shops");
      return;
    }

    if (nextView === "products") {
      setSelectedCategory("products");
      router.push("/products");
      return;
    }

    if (nextView === "serviceProviders") {
      setSelectedCategory("providers");
      router.push("/providers");
      return;
    }

    setSelectedCategory("services");
    router.push("/services");
  }, [router, setSelectedCategory, setViewType]);

  const handleFeaturedClick = useCallback(() => {
    router.push("/featured");
  }, [router]);

  const handleDealsClick = useCallback(() => {
    router.push("/deals");
  }, [router]);

  const handleNewClick = useCallback(() => {
    router.push("/new");
  }, [router]);

  const handleCategoryChange = useCallback((category: string) => {
    setSelectedNavbarCategory(viewType, category);
  }, [viewType, setSelectedNavbarCategory]);

  return (
    <header role="banner" className="relative z-50">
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
          viewType={viewType}
          activeCategory={selectedNavbarCategories[viewType]}
          onCategoryChange={handleCategoryChange}
        />
      ) : null}
      <NavbarAsSidebar
        isOpen={isMobileMenuOpen}
        onClose={handleCloseMobileMenu}
        triggerRef={mobileMenuTriggerRef}
      />
    </header>
  );
});
