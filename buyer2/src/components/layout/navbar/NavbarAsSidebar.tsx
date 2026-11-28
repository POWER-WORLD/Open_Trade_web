"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useState, useRef } from "react";

import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useSwipeDismiss } from "@/hooks/useSwipeDismiss";
import {
  AUTH_CHANGED_EVENT_NAME,
  getBuyerDisplayName,
  getBuyerGreetingName,
  getUser,
  isAuthenticated,
  logout,
} from "@/services/auth";
import type { BuyerUser } from "@/types/account";
import { AppIcon } from "@/components/ui/AppIcon";

export interface NavbarAsSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
}

interface NavLinkItem {
  href: string;
  icon: string;
  label: string;
  badge?: string;
}

const accountLinks: NavLinkItem[] = [
  { href: "/profile", icon: "fa-regular fa-user", label: "My Profile" },
  { href: "/shops", icon: "fa-solid fa-table-columns", label: "Buyer Dashboard" },
  { href: "/addresses", icon: "fa-solid fa-location-dot", label: "Address Management" },
  { href: "/settings", icon: "fa-solid fa-gear", label: "Account Settings" },
];

const sellerOptionsLinks: NavLinkItem[] = [
  { href: "#", icon: "fa-solid fa-chart-line", label: "Seller Dashboard" },
  { href: "#", icon: "fa-solid fa-repeat", label: "Switch to Seller" },
  { href: "#", icon: "fa-solid fa-store", label: "Start Selling" },
];

const quickAccessLinks: NavLinkItem[] = [
  { href: "/deals", icon: "fa-solid fa-tag", label: "Today's Deals", badge: "Hot" },
  { href: "/orders", icon: "fa-solid fa-clock-rotate-left", label: "Order History" },
  { href: "/wishlist", icon: "fa-regular fa-heart", label: "Wishlist" },
  { href: "/cart", icon: "fa-solid fa-cart-shopping", label: "Shopping Cart" },
];

const marketplaceExploreLinks: NavLinkItem[] = [
  { href: "/shops", icon: "fa-solid fa-store", label: "All Shops" },
  { href: "/products", icon: "fa-solid fa-boxes-stacked", label: "All Products" },
  { href: "/providers", icon: "fa-solid fa-briefcase", label: "All Service Providers" },
  { href: "/services", icon: "fa-solid fa-list-check", label: "All Services" },
  { href: "/featured", icon: "fa-solid fa-star", label: "Featured" },
  { href: "/new", icon: "fa-solid fa-sparkles", label: "New Arrivals" },
];

export const NavbarAsSidebar = memo(function NavbarAsSidebar({ isOpen, onClose, triggerRef }: NavbarAsSidebarProps) {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [userDisplayName, setUserDisplayName] = useState("Buyer");
  const asideRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Focus trapping & scroll lock hook
  useFocusTrap<HTMLElement>({
    isOpen,
    onClose,
    containerRef: asideRef,
    initialFocusRef: closeButtonRef,
    returnFocusRef: triggerRef,
    lockScroll: true,
    closeOnEscape: true,
  });

  // Touch swipe to dismiss drawer (swipe left)
  useSwipeDismiss<HTMLElement>({
    isOpen,
    onDismiss: onClose,
    elementRef: asideRef,
    direction: "left",
    threshold: 60,
  });

  useEffect(() => {
    const syncAuthState = () => {
      const user = getUser() as BuyerUser | null;
      const resolvedName = getBuyerDisplayName(user);

      setLoggedIn(isAuthenticated());
      setUserDisplayName(resolvedName);
    };

    syncAuthState();

    window.addEventListener("storage", syncAuthState);
    window.addEventListener(AUTH_CHANGED_EVENT_NAME, syncAuthState);

    return () => {
      window.removeEventListener("storage", syncAuthState);
      window.removeEventListener(AUTH_CHANGED_EVENT_NAME, syncAuthState);
    };
  }, []);

  const greetingName = useMemo(() => getBuyerGreetingName(userDisplayName), [userDisplayName]);

  const handleLogout = useCallback(() => {
    logout();
    setLoggedIn(false);
    setUserDisplayName("Buyer");
    onClose();
    router.push("/login");
  }, [onClose, router]);

  return (
    <div
      id="mobile-navigation-overlay"
      className={`fixed inset-0 z-[70] lg:hidden transition-all duration-300 ${
        isOpen ? "pointer-events-auto visible opacity-100" : "pointer-events-none invisible opacity-0"
      }`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-in Drawer */}
      <aside
        ref={asideRef}
        id="mobile-navigation-drawer"
        tabIndex={-1}
        className={`relative flex h-full w-[86%] max-w-[360px] flex-col overflow-hidden bg-white shadow-2xl transition-transform duration-300 ease-out focus:outline-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation drawer"
      >
        {/* Top Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-100 bg-white/95 px-4 py-3 backdrop-blur-sm shadow-2xs">
          <div
            onClick={onClose}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                onClose();
              }
            }}
            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg p-0.5"
            aria-label="OpenedTrade Home"
          >
            <OpenedTradeLogo size="sm" />
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-colors hover:bg-amber-100 hover:text-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            aria-label="Close menu"
          >
            <AppIcon name="xmark" className="text-sm" />
          </button>
        </div>

        {/* User Greeting Banner */}
        <div className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-3 text-slate-950 shadow-xs">
          <div className="flex items-center gap-2.5 text-sm font-bold">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/10 text-slate-950 text-xs font-black">
              <AppIcon name="user" />
            </span>
            <span className="truncate">{loggedIn ? `Hi, ${greetingName}` : "Welcome to OpenedTrade"}</span>
          </div>
        </div>

        {/* Scrollable Nav Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4">
          {/* Auth State Box */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 shadow-2xs">
            {loggedIn ? (
              <div className="space-y-2">
                <p className="text-center text-xs text-slate-600">
                  Signed in as <span className="font-bold text-slate-900">{userDisplayName}</span>
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 transition-all hover:bg-rose-50 hover:border-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <AppIcon name="arrow-right-from-bracket" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  href="/login"
                  onClick={onClose}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2.5 text-center text-xs font-extrabold text-slate-950 shadow-xs transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <AppIcon name="right-to-bracket" />
                  <span>Sign In</span>
                </Link>
                <p className="text-center text-[11px] text-slate-500">
                  New customer?{" "}
                  <Link
                    href="/signup"
                    onClick={onClose}
                    className="font-bold text-amber-600 hover:text-amber-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
                  >
                    Start here.
                  </Link>
                </p>
              </div>
            )}
          </div>

          {/* Explore Marketplace Section */}
          <nav aria-label="Marketplace categories" className="border-b border-gray-100 pb-3">
            <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Explore Marketplace
            </p>
            <ul className="mt-2 space-y-1">
              {marketplaceExploreLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <div className="flex items-center gap-3">
                      <AppIcon name={`${item.icon} w-4 text-xs text-amber-500`} />
                      <span>{item.label}</span>
                    </div>
                    <AppIcon name="chevron-right" className="text-[10px] text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Quick Access Section */}
          <nav aria-label="Quick access" className="border-b border-gray-100 pb-3">
            <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Quick Access
            </p>
            <ul className="mt-2 space-y-1">
              {quickAccessLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <div className="flex items-center gap-3">
                      <AppIcon name={`${item.icon} w-4 text-xs text-amber-500`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge ? (
                      <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                        {item.badge}
                      </span>
                    ) : (
                      <AppIcon name="chevron-right" className="text-[10px] text-slate-300" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Your Account Section */}
          <nav aria-label="Account navigation" className="border-b border-gray-100 pb-3">
            <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Your Account
            </p>
            <ul className="mt-2 space-y-1">
              {accountLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <div className="flex items-center gap-3">
                      <AppIcon name={`${item.icon} w-4 text-xs text-amber-500`} />
                      <span>{item.label}</span>
                    </div>
                    <AppIcon name="chevron-right" className="text-[10px] text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Seller Space Section */}
          <nav aria-label="Seller options" className="pb-3">
            <p className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Seller Options
            </p>
            <ul className="mt-2 space-y-1">
              {sellerOptionsLinks.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <div className="flex items-center gap-3">
                      <AppIcon name={`${item.icon} w-4 text-xs text-amber-500`} />
                      <span>{item.label}</span>
                    </div>
                    <AppIcon name="chevron-right" className="text-[10px] text-slate-300" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-slate-100 bg-slate-50/70 p-3 text-center text-[10px] text-slate-400">
          <span>OpenedTrade Marketplace · Version 2.0</span>
        </div>
      </aside>
    </div>
  );
});
