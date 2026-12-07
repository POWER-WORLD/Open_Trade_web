"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import { buyerApi } from "@/services/api";
import {
  AUTH_CHANGED_EVENT_NAME,
  getBuyerDisplayName,
  getBuyerGreetingName,
  getUser,
  isAuthenticated,
  logout,
} from "@/services/auth";
import type { BuyerAddress, BuyerCartItem, BuyerProfile, BuyerUser } from "@/types/account";
import { AppIcon } from "@/components/ui/AppIcon";

export interface NavbarRowTwoProps {
  onOpenMobileMenu: () => void;
  mobileMenuTriggerRef?: React.RefObject<HTMLButtonElement | null>;
  isMobileMenuOpen?: boolean;
}

const GUEST_COUNTRY_LABEL = "INDIA";
const CART_UPDATED_EVENT_NAME = "buyer:cart-updated";

export const NavbarRowTwo = memo(function NavbarRowTwo({
  onOpenMobileMenu,
  mobileMenuTriggerRef,
  isMobileMenuOpen = false,
}: NavbarRowTwoProps) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [userDisplayName, setUserDisplayName] = useState("Buyer");
  const [deliveryLabel, setDeliveryLabel] = useState(GUEST_COUNTRY_LABEL);
  const [productCartCount, setProductCartCount] = useState(0);
  const [serviceCartCount, setServiceCartCount] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  // Monitor scroll for subtle sticky header depth effect
  useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > 8;
      setIsScrolled(scrolled);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const setGuestDefaults = () => {
      if (!isMounted) {
        return;
      }

      setDeliveryLabel(GUEST_COUNTRY_LABEL);
      setProductCartCount(0);
      setServiceCartCount(0);
    };

    let isSyncing = false;
    let activeController: AbortController | null = null;

    const syncCartOnly = async () => {
      if (!isAuthenticated()) {
        setProductCartCount(0);
        setServiceCartCount(0);
        return;
      }
      try {
        const cartResult = await buyerApi.getCart();
        if (!isMounted) return;
        const cartItems = (cartResult?.data?.items ?? []) as BuyerCartItem[];
        const nextProductCount = cartItems
          .filter((item) => (item.product_or_service ?? item.item_type) === "product")
          .reduce((total, item) => total + Number(item.order_item_quantity ?? 0), 0);
        const nextServiceCount = cartItems
          .filter((item) => (item.product_or_service ?? item.item_type) === "service")
          .reduce((total, item) => total + Number(item.order_item_quantity ?? 0), 0);
        setProductCartCount(nextProductCount);
        setServiceCartCount(nextServiceCount);
      } catch {
        // keep current counts
      }
    };

    const syncNavbarState = async () => {
      if (isSyncing) return;
      isSyncing = true;
      activeController?.abort();
      activeController = new AbortController();

      try {
        const user = getUser() as BuyerUser | null;
        const authenticated = isAuthenticated();
        const resolvedName = getBuyerDisplayName(user);

        if (!isMounted) {
          return;
        }

        setLoggedIn(authenticated);
        setUserDisplayName(resolvedName);

        if (!authenticated) {
          setGuestDefaults();
          return;
        }

        const [addressesResult, cartResult, profileResult] = await Promise.allSettled([
          buyerApi.getAddresses(),
          buyerApi.getCart(),
          buyerApi.getProfile(),
        ]);

        if (!isMounted) {
          return;
        }

        if (profileResult.status === "fulfilled") {
          const profile = profileResult.value?.data?.profile as BuyerProfile | undefined;
          if (profile?.buyer_full_name) {
            const profileFullName = profile.buyer_full_name.trim();
            if (profileFullName) {
              setUserDisplayName(profileFullName);

              const currentUser = (getUser() || {}) as BuyerUser;
              if (currentUser.buyer_full_name !== profileFullName) {
                if (typeof window !== "undefined") {
                  localStorage.setItem(
                    "buyer_auth_user",
                    JSON.stringify({
                      ...currentUser,
                      buyer_full_name: profileFullName,
                      buyer_email: profile.buyer_email || currentUser.buyer_email,
                      buyer_phone_number: profile.buyer_phone_number || currentUser.buyer_phone_number,
                    }),
                  );
                }
              }
            }
          }
        }

        if (addressesResult.status === "fulfilled") {
          const addresses = (addressesResult.value?.data?.items ?? []) as BuyerAddress[];
          const defaultAddress =
            addresses.find((address) => Boolean(address.address_is_default)) ??
            addresses[0];

          if (defaultAddress) {
            const city = defaultAddress.address_city?.trim();
            setDeliveryLabel(city || "Set Address");
          } else {
            setDeliveryLabel("Set Address");
          }
        } else {
          setDeliveryLabel("Set Address");
        }

        if (cartResult.status === "fulfilled") {
          const cartItems = (cartResult.value?.data?.items ?? []) as BuyerCartItem[];

          const nextProductCount = cartItems
            .filter((item) => (item.product_or_service ?? item.item_type) === "product")
            .reduce((total, item) => total + Number(item.order_item_quantity ?? 0), 0);

          const nextServiceCount = cartItems
            .filter((item) => (item.product_or_service ?? item.item_type) === "service")
            .reduce((total, item) => total + Number(item.order_item_quantity ?? 0), 0);

          setProductCartCount(nextProductCount);
          setServiceCartCount(nextServiceCount);
        } else {
          setProductCartCount(0);
          setServiceCartCount(0);
        }
      } finally {
        isSyncing = false;
      }
    };

    const handleSync = () => {
      void syncNavbarState();
    };

    const handleCartSync = () => {
      void syncCartOnly();
    };

    void syncNavbarState();

    window.addEventListener("storage", handleSync);
    window.addEventListener(CART_UPDATED_EVENT_NAME, handleCartSync);
    window.addEventListener(AUTH_CHANGED_EVENT_NAME, handleSync);

    return () => {
      isMounted = false;
      activeController?.abort();
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(CART_UPDATED_EVENT_NAME, handleCartSync);
      window.removeEventListener(AUTH_CHANGED_EVENT_NAME, handleSync);
    };
  }, []);

  const handleLoggedOut = useCallback(() => {
    setLoggedIn(false);
    setUserDisplayName("Buyer");
    setDeliveryLabel(GUEST_COUNTRY_LABEL);
    setProductCartCount(0);
    setServiceCartCount(0);
  }, []);

  return (
    <nav
      id="navbar-row-2"
      aria-label="Main marketplace navigation"
      className={`relative z-30 bg-white/95 backdrop-blur-md py-2 text-slate-800 transition-shadow duration-200 border-b border-gray-200/80 ${
        isScrolled ? "shadow-md" : "shadow-xs"
      }`}
    >
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-3 px-3 md:px-4 lg:flex-nowrap lg:gap-4 lg:px-5 xl:px-6">
        <NavbarLogo
          onOpenMobileMenu={onOpenMobileMenu}
          mobileMenuTriggerRef={mobileMenuTriggerRef}
          isMobileMenuOpen={isMobileMenuOpen}
          deliveryLabel={deliveryLabel}
          productCartCount={productCartCount}
          serviceCartCount={serviceCartCount}
          loggedIn={loggedIn}
        />
        <NavbarSearch />
        <NavbarActions
          loggedIn={loggedIn}
          userDisplayName={userDisplayName}
          productCartCount={productCartCount}
          serviceCartCount={serviceCartCount}
          onLoggedOut={handleLoggedOut}
        />
      </div>
    </nav>
  );
});

interface NavbarLogoProps {
  onOpenMobileMenu: () => void;
  mobileMenuTriggerRef?: React.RefObject<HTMLButtonElement | null>;
  isMobileMenuOpen?: boolean;
  deliveryLabel: string;
  productCartCount: number;
  serviceCartCount: number;
  loggedIn: boolean;
}

const NavbarLogo = memo(function NavbarLogo({
  onOpenMobileMenu,
  mobileMenuTriggerRef,
  isMobileMenuOpen = false,
  deliveryLabel,
  productCartCount,
  serviceCartCount,
  loggedIn,
}: NavbarLogoProps) {
  const cartHref = loggedIn ? "/cart" : "/login?redirectAfterLogin=%2Fcart";
  const addressHref = loggedIn ? "/addresses" : "/login?redirectAfterLogin=%2Faddresses";

  return (
    <div className="flex w-full items-center justify-between lg:w-auto">
      <div className="flex items-center gap-2 sm:gap-4 min-w-0">
        <Link
          href="/"
          id="logo"
          className="flex shrink-0 items-center cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          aria-label="OpenedTrade homepage"
        >
          <OpenedTradeLogo size="md" href="" />
        </Link>
        <Link
          href={addressHref}
          className="hidden xs:flex sm:flex max-w-[130px] sm:max-w-[170px] min-w-0 items-center gap-1.5 sm:gap-2 rounded-xl border border-transparent px-2 py-1 text-left transition-all hover:bg-amber-50/70 hover:border-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          aria-label={`Deliver to ${deliveryLabel}`}
        >
          <span aria-hidden="true" className="text-base leading-none shrink-0">🇮🇳</span>
          <div className="min-w-0 leading-tight">
            <div className="text-[10px] font-medium text-slate-500">Deliver to</div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 sm:text-sm">
              <span className="truncate">{deliveryLabel}</span>
            </div>
          </div>
        </Link>
      </div>

      <div className="flex lg:hidden shrink-0 items-center space-x-1.5 sm:space-x-3">
        <Link
          href="/messages"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-amber-50 hover:text-amber-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          aria-label="View messages and notifications"
        >
          <AppIcon name="bell" className="text-lg" />
        </Link>
        <Link
          href={cartHref}
          className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-slate-800 hover:bg-amber-50 hover:text-amber-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          aria-label={`Shopping cart with ${productCartCount} products and ${serviceCartCount} services`}
        >
          <AppIcon name="shopping-cart" className="text-lg text-slate-800" />
          <span className="inline-flex flex-col items-center rounded-md bg-gradient-to-r from-amber-400 to-amber-500 px-1.5 py-[2px] text-[9px] font-extrabold leading-none text-slate-950 shadow-xs">
            <span>{`P:${productCartCount}`}</span>
            <span>{`S:${serviceCartCount}`}</span>
          </span>
        </Link>
        <button
          ref={mobileMenuTriggerRef}
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-amber-50 hover:text-amber-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          onClick={onOpenMobileMenu}
          aria-label="Open mobile navigation menu"
          aria-haspopup="dialog"
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
        >
          <AppIcon name="bars" className="text-lg" />
        </button>
      </div>
    </div>
  );
});

const NavbarSearch = memo(function NavbarSearch() {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchScope, setSearchScope] = useState("all");
  const [isSearching, setIsSearching] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Keyboard shortcut listener: "/" or "Ctrl+K" / "Cmd+K" to focus search
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is actively in another input, textarea, or contentEditable
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.key === "/" && !isInput) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  const handleClear = useCallback(() => {
    setSearchTerm("");
    searchInputRef.current?.focus();
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (searchTerm) {
        setSearchTerm("");
      } else {
        searchInputRef.current?.blur();
      }
    }
  }, [searchTerm]);

  const handleSubmit = useCallback((event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;

    setIsSearching(true);
    let target = `/products?q=${encodeURIComponent(query)}`;
    if (searchScope === "shops") {
      target = `/shops?q=${encodeURIComponent(query)}`;
    } else if (searchScope === "services") {
      target = `/services?q=${encodeURIComponent(query)}`;
    } else if (searchScope === "providers") {
      target = `/providers?q=${encodeURIComponent(query)}`;
    }

    router.push(target);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      setIsSearching(false);
    }, 1200);
  }, [searchScope, router, searchTerm]);

  return (
    <form
      role="search"
      aria-label="Site search"
      onSubmit={handleSubmit}
      className="flex-grow w-full lg:w-auto order-last lg:order-none relative group"
    >
      <div
        className={`flex w-full items-center rounded-2xl border bg-white overflow-hidden shadow-xs transition-all duration-200 ${
          isFocused
            ? "border-amber-500 ring-2 ring-amber-400/30 shadow-md"
            : "border-slate-300 hover:border-slate-400"
        }`}
      >
        {/* Scope selector */}
        <select
          value={searchScope}
          onChange={(e) => setSearchScope(e.target.value)}
          className="hidden min-w-[125px] cursor-pointer border-r border-slate-200 bg-slate-50/90 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-amber-50/50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500 focus:bg-amber-50/30 sm:block transition-colors"
          aria-label="Search scope filter"
        >
          <option value="all">All Categories</option>
          <option value="products">Products</option>
          <option value="services">Services</option>
          <option value="shops">Shops</option>
          <option value="providers">Providers</option>
        </select>

        {/* Search input field */}
        <div className="relative flex-grow flex items-center">
          <input
            ref={searchInputRef}
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onKeyDown={handleKeyDown}
            className="w-full px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent [&::-webkit-search-cancel-button]:hidden"
            placeholder="Search products, shops, services & providers..."
            aria-label="Search query"
            autoComplete="off"
            spellCheck="false"
          />

          {/* Clear button when search text exists */}
          {searchTerm && (
            <button
              type="button"
              onClick={handleClear}
              className="mr-2 flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-500 transition-colors"
              aria-label="Clear search input"
            >
              <AppIcon name="xmark" className="text-xs" />
            </button>
          )}

          {/* Keyboard shortcut hint (hidden on small screens) */}
          {!searchTerm && !isFocused && (
            <div className="hidden xl:flex items-center mr-3 pointer-events-none text-[10px] font-mono text-slate-400 bg-slate-100 border border-slate-200/80 rounded px-1.5 py-0.5">
              <span>/</span>
            </div>
          )}
        </div>

        {/* Submit button */}
        <button
          type="submit"
          disabled={isSearching}
          className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2 text-slate-950 font-bold transition-all hover:brightness-105 active:scale-95 cursor-pointer disabled:opacity-75 flex items-center justify-center min-w-[46px] shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
          aria-label="Submit search query"
        >
          {isSearching ? (
            <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />
          ) : (
            <AppIcon name="magnifying-glass" className="text-slate-950 text-sm" />
          )}
        </button>
      </div>
    </form>
  );
});

interface NavbarActionsProps {
  loggedIn: boolean;
  userDisplayName: string;
  productCartCount: number;
  serviceCartCount: number;
  onLoggedOut: () => void;
}

const NavbarActions = memo(function NavbarActions({
  loggedIn,
  userDisplayName,
  productCartCount,
  serviceCartCount,
  onLoggedOut,
}: NavbarActionsProps) {
  const router = useRouter();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const greetingName = useMemo(() => getBuyerGreetingName(userDisplayName), [userDisplayName]);
  const cartHref = loggedIn ? "/cart" : "/login?redirectAfterLogin=%2Fcart";

  const clearCloseTimer = useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const handleOpenMenu = useCallback(() => {
    clearCloseTimer();
    setAccountMenuOpen(true);
  }, [clearCloseTimer]);

  const handleScheduleCloseMenu = useCallback(() => {
    clearCloseTimer();
    closeTimeoutRef.current = setTimeout(() => {
      setAccountMenuOpen(false);
    }, 150);
  }, [clearCloseTimer]);

  useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  // Handle clicking outside or Escape to close account dropdown
  useEffect(() => {
    if (!accountMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        clearCloseTimer();
        setAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearCloseTimer();
        setAccountMenuOpen(false);
        triggerBtnRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen, clearCloseTimer]);

  const handleLogout = useCallback(() => {
    clearCloseTimer();
    logout();
    onLoggedOut();
    setAccountMenuOpen(false);
    router.push("/login");
  }, [clearCloseTimer, onLoggedOut, router]);

  return (
    <div className="hidden items-center space-x-2.5 lg:flex xl:space-x-4">
      {/* Account Dropdown */}
      <div
        ref={dropdownRef}
        id="account-dropdown"
        className="relative group"
        onMouseEnter={handleOpenMenu}
        onMouseLeave={handleScheduleCloseMenu}
      >
        <button
          ref={triggerBtnRef}
          type="button"
          onClick={() => {
            clearCloseTimer();
            setAccountMenuOpen((prev) => !prev);
          }}
          className="border border-transparent hover:border-amber-200 hover:bg-amber-50/60 px-3 py-1.5 rounded-xl transition-all flex items-center space-x-2.5 text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer"
          aria-label="Account and user options menu"
          aria-haspopup="menu"
          aria-expanded={accountMenuOpen}
          aria-controls="account-dropdown-menu"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <AppIcon name="user" className="text-sm" />
          </div>
          <div className="text-left leading-tight">
            <div className="text-[11px] font-medium text-slate-500">
              {loggedIn ? `Hello, ${greetingName}` : "Sign in / Register"}
            </div>
            <div className="font-bold flex items-center text-xs sm:text-sm text-slate-900">
              Account &amp; Lists
              <AppIcon
                name={`fa-solid fa-chevron-down text-[10px] ml-1.5 text-slate-400 transition-transform duration-200 ${
                  accountMenuOpen ? "rotate-180 text-amber-600" : "group-hover:text-amber-600"
                }`} />
            </div>
          </div>
        </button>

        {/* Hover bridge (pt-2) + Dropdown Menu — zero cursor gap between trigger and panel */}
        <div
          id="account-dropdown-menu"
          role="menu"
          aria-label="Account menu options"
          aria-hidden={!accountMenuOpen}
          className={`absolute right-0 top-full z-50 w-80 pt-2 transition-all duration-150 ${
            accountMenuOpen
              ? "opacity-100 visible translate-y-0 pointer-events-auto"
              : "opacity-0 invisible -translate-y-1 pointer-events-none"
          }`}
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-800 shadow-2xl">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            {loggedIn ? (
              <p className="text-sm text-center text-slate-700">
                Signed in as <span className="font-bold text-slate-900">{userDisplayName}</span>
              </p>
            ) : (
              <>
                <Link
                  href="/login"
                  role="menuitem"
                  onClick={() => setAccountMenuOpen(false)}
                  className="w-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 py-2.5 rounded-xl font-bold transition-all inline-block text-center shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  Sign In
                </Link>
                <div className="text-xs mt-2.5 text-center text-slate-500">
                  New customer?{" "}
                  <Link
                    href="/signup"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-amber-600 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
                  >
                    Start here
                  </Link>
                </div>
              </>
            )}
          </div>

          <div className="p-3 grid grid-cols-2 gap-3 border-t border-slate-100 mt-2">
            <div>
              <h4 className="font-bold mb-2 text-xs uppercase tracking-wider text-slate-400">
                Your Account
              </h4>
              <ul className="space-y-1.5 text-sm" role="none">
                <li>
                  <Link
                    href="/profile"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-slate-700 hover:text-amber-600 font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    My Profile
                  </Link>
                </li>
                <li role="none">
                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-slate-700 hover:text-amber-600 font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Buyer Dashboard
                  </Link>
                </li>
                <li>
                  <Link
                    href="/addresses"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-slate-700 hover:text-amber-600 font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Addresses
                  </Link>
                </li>
                <li>
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-slate-700 hover:text-amber-600 font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Settings
                  </Link>
                </li>
                {loggedIn ? (
                  <li>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="text-rose-600 hover:underline font-medium text-left w-full py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
                    >
                      Logout
                    </button>
                  </li>
                ) : (
                  <li>
                    <Link
                      href="/login"
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="text-amber-600 hover:underline font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    >
                      Login
                    </Link>
                  </li>
                )}
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-2 text-xs uppercase tracking-wider text-slate-400">
                Quick Access
              </h4>
              <ul className="space-y-1.5 text-sm" role="none">
                <li>
                  <Link
                    href="/wishlist"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-slate-700 hover:text-amber-600 font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Watchlist
                  </Link>
                </li>
                <li>
                  <Link
                    href="/orders"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-slate-700 hover:text-amber-600 font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Returns &amp; Orders
                  </Link>
                </li>
                <li>
                  <Link
                    href="/messages"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-slate-700 hover:text-amber-600 font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Customer Support
                  </Link>
                </li>
                <li>
                  <Link
                    href="/orders"
                    role="menuitem"
                    onClick={() => setAccountMenuOpen(false)}
                    className="text-slate-700 hover:text-amber-600 font-medium block py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Track Order
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <Link
        href="/messages"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-slate-700 transition-all hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        aria-label="Messages & Notifications"
      >
        <AppIcon name="bell" className="text-lg" />
      </Link>

      {/* Cart Button */}
      <Link
        href={cartHref}
        id="cart-button"
        aria-label={`Shopping cart containing ${productCartCount} products and ${serviceCartCount} services`}
        className={`border border-transparent px-3 py-1.5 rounded-xl transition-all flex items-center gap-2.5 whitespace-nowrap text-slate-800 hover:bg-amber-50/70 hover:border-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
          loggedIn ? "" : "opacity-80 hover:opacity-100"
        }`}
      >
        <div className="relative">
          <AppIcon name="shopping-cart" className="text-xl text-slate-800" />
        </div>
        <div className="flex flex-col items-start leading-tight">
          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
            Cart
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-amber-400 to-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-slate-950 shadow-xs">
            <span>{`P:${productCartCount}`}</span>
            <span className="text-slate-700">|</span>
            <span>{`S:${serviceCartCount}`}</span>
          </span>
        </div>
      </Link>
    </div>
  );
});
