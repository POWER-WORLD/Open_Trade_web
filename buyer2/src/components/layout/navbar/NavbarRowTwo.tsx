"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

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

type NavbarRowTwoProps = {
  onOpenMobileMenu: () => void;
};

const GUEST_COUNTRY_LABEL = "INDIA";
const CART_UPDATED_EVENT_NAME = "buyer:cart-updated";

export function NavbarRowTwo({ onOpenMobileMenu }: NavbarRowTwoProps) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [userDisplayName, setUserDisplayName] = useState("Buyer");
  const [deliveryLabel, setDeliveryLabel] = useState(GUEST_COUNTRY_LABEL);
  const [productCartCount, setProductCartCount] = useState(0);
  const [serviceCartCount, setServiceCartCount] = useState(0);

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
                // Update storage quietly without triggering self-looping auth event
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
      window.removeEventListener("storage", handleSync);
      window.removeEventListener(CART_UPDATED_EVENT_NAME, handleCartSync);
      window.removeEventListener(AUTH_CHANGED_EVENT_NAME, handleSync);
    };
  }, []);

  const handleLoggedOut = () => {
    setLoggedIn(false);
    setUserDisplayName("Buyer");
    setDeliveryLabel(GUEST_COUNTRY_LABEL);
    setProductCartCount(0);
    setServiceCartCount(0);
  };

  return (
    <nav id="navbar-row-2" className="sticky top-0 z-50 bg-white/95 backdrop-blur-md py-2 text-slate-800 shadow-xs border-b border-gray-200/80 lg:py-2">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-3 px-3 md:px-4 lg:flex-nowrap lg:gap-4 lg:px-5 xl:px-6">
        <NavbarLogo
          onOpenMobileMenu={onOpenMobileMenu}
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
}

type NavbarLogoProps = {
  onOpenMobileMenu: () => void;
  deliveryLabel: string;
  productCartCount: number;
  serviceCartCount: number;
  loggedIn: boolean;
};

function NavbarLogo({
  onOpenMobileMenu,
  deliveryLabel,
  productCartCount,
  serviceCartCount,
  loggedIn,
}: NavbarLogoProps) {
  const cartHref = loggedIn ? "/cart" : "/login?redirectAfterLogin=%2Fcart";
  const addressHref = loggedIn ? "/addresses" : "/login?redirectAfterLogin=%2Faddresses";

  return (
    <div className="flex w-full items-center justify-between lg:w-auto">
      <div className="flex items-center gap-3 sm:gap-4">
        <div id="logo" className="flex items-center cursor-pointer">
          <OpenedTradeLogo size="md" />
        </div>
        <Link
          href={addressHref}
          className="flex max-w-[170px] items-center gap-2 rounded-xl border border-transparent px-2.5 py-1 text-left transition-all hover:bg-amber-50/70 hover:border-amber-200"
          aria-label="Delivery address"
        >
          <span aria-hidden="true" className="text-base leading-none">🇮🇳</span>
          <div className="leading-tight">
            <div className="text-[10px] font-medium text-slate-500">Deliver to</div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 sm:text-sm">
              <span className="truncate">{deliveryLabel}</span>
            </div>
          </div>
        </Link>
      </div>

      <div className="flex lg:hidden items-center space-x-3">
        <Link href="/messages" className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-amber-50 hover:text-amber-600 transition-colors" aria-label="Notifications">
          <i className="fa-regular fa-bell text-lg" />
        </Link>
        <Link href={cartHref} className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-slate-800 hover:bg-amber-50 hover:text-amber-600 transition-colors" aria-label="Cart">
          <i className="fa-solid fa-shopping-cart text-lg text-slate-800" />
          <span className="inline-flex flex-col items-center rounded-md bg-gradient-to-r from-amber-400 to-amber-500 px-1.5 py-[2px] text-[9px] font-extrabold leading-none text-slate-950 shadow-xs">
            <span>{`P:${productCartCount}`}</span>
            <span>{`S:${serviceCartCount}`}</span>
          </span>
        </Link>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 hover:bg-amber-50 hover:text-amber-600 transition-colors"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
        >
          <i className="fa-solid fa-bars text-lg" />
        </button>
      </div>
    </div>
  );
}

function NavbarSearch() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("all");
  const [isSearching, setIsSearching] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;

    setIsSearching(true);
    let target = `/products?q=${encodeURIComponent(query)}`;
    if (category === "shops") {
      target = `/shops?q=${encodeURIComponent(query)}`;
    } else if (category === "services") {
      target = `/services?q=${encodeURIComponent(query)}`;
    } else if (category === "providers") {
      target = `/providers?q=${encodeURIComponent(query)}`;
    }

    router.push(target);
    setTimeout(() => {
      setIsSearching(false);
    }, 1200);
  };

  return (
    <form onSubmit={handleSubmit} className="flex-grow w-full lg:w-auto order-last lg:order-none relative group">
      <div className="flex w-full rounded-2xl border border-slate-300 bg-white overflow-hidden shadow-xs focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-400/25 transition-all">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="hidden min-w-[125px] cursor-pointer border-r border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-amber-50/50 hover:text-slate-900 focus:outline-none sm:block"
          aria-label="Search category"
        >
          <option value="all">All Categories</option>
          <option value="products">Products</option>
          <option value="services">Services</option>
          <option value="shops">Shops</option>
          <option value="providers">Providers</option>
        </select>
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-grow px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          placeholder="Search products, shops, services & providers..."
          aria-label="Search"
        />
        <button
          type="submit"
          disabled={isSearching}
          className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2 text-slate-950 font-bold transition-all hover:brightness-105 active:scale-95 cursor-pointer disabled:opacity-75 flex items-center justify-center min-w-[46px] shadow-xs"
          aria-label="Submit search"
        >
          {isSearching ? <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" /> : <i className="fa-solid fa-magnifying-glass text-slate-950 text-sm" />}
        </button>
      </div>
    </form>
  );
}

type NavbarActionsProps = {
  loggedIn: boolean;
  userDisplayName: string;
  productCartCount: number;
  serviceCartCount: number;
  onLoggedOut: () => void;
};

function NavbarActions({
  loggedIn,
  userDisplayName,
  productCartCount,
  serviceCartCount,
  onLoggedOut,
}: NavbarActionsProps) {
  const router = useRouter();

  const greetingName = useMemo(() => getBuyerGreetingName(userDisplayName), [userDisplayName]);
  const cartHref = loggedIn ? "/cart" : "/login?redirectAfterLogin=%2Fcart";

  const handleLogout = () => {
    logout();
    onLoggedOut();
    router.push("/login");
  };

  return (
    <div className="hidden items-center space-x-2.5 lg:flex xl:space-x-4">
      {/* Account Dropdown */}
      <div id="account-dropdown" className="relative group">
        <button
          type="button"
          className="border border-transparent hover:border-amber-200 hover:bg-amber-50/60 px-3 py-1.5 rounded-xl transition-all flex items-center space-x-2.5 text-slate-800"
          aria-label="Account and lists"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <i className="fa-regular fa-user text-sm" />
          </div>
          <div className="text-left leading-tight">
            <div className="text-[11px] font-medium text-slate-500">{loggedIn ? `Hello, ${greetingName}` : "Sign in / Register"}</div>
            <div className="font-bold flex items-center text-xs sm:text-sm text-slate-900">
              Account &amp; Lists
              <i className="fa-solid fa-chevron-down text-[10px] ml-1.5 text-slate-400 group-hover:text-amber-600 transition-colors" />
            </div>
          </div>
        </button>

        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 text-slate-800 shadow-2xl opacity-0 invisible transition-all duration-200 group-hover:visible group-hover:opacity-100">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            {loggedIn ? (
              <p className="text-sm text-center text-slate-700">
                Signed in as <span className="font-bold text-slate-900">{userDisplayName}</span>
              </p>
            ) : (
              <>
                <Link
                  href="/login"
                  className="w-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 py-2.5 rounded-xl font-bold transition-all inline-block text-center shadow-sm"
                >
                  Sign In
                </Link>
                <div className="text-xs mt-2.5 text-center text-slate-500">
                  New customer?{" "}
                  <Link href="/signup" className="text-amber-600 font-semibold hover:underline">
                    Start here
                  </Link>
                </div>
              </>
            )}
          </div>

          <div className="p-3 grid grid-cols-2 gap-3 border-t border-slate-100 mt-2">
            <div>
              <h4 className="font-bold mb-2 text-xs uppercase tracking-wider text-slate-400">Your Account</h4>
              <ul className="space-y-1.5 text-sm">
                <li><Link href="/profile" className="text-slate-700 hover:text-amber-600 font-medium">My Profile</Link></li>
                <li><Link href="/shops" className="text-slate-700 hover:text-amber-600 font-medium">Buyer Dashboard</Link></li>
                <li><Link href="/addresses" className="text-slate-700 hover:text-amber-600 font-medium">Addresses</Link></li>
                <li><Link href="/settings" className="text-slate-700 hover:text-amber-600 font-medium">Settings</Link></li>
                {loggedIn ? (
                  <li>
                    <button type="button" onClick={handleLogout} className="text-rose-600 hover:underline font-medium">
                      Logout
                    </button>
                  </li>
                ) : (
                  <li><Link href="/login" className="text-amber-600 hover:underline font-medium">Login</Link></li>
                )}
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-2 text-xs uppercase tracking-wider text-slate-400">Quick Access</h4>
              <ul className="space-y-1.5 text-sm">
                <li><Link href="/wishlist" className="text-slate-700 hover:text-amber-600 font-medium">Watchlist</Link></li>
                <li><Link href="/orders" className="text-slate-700 hover:text-amber-600 font-medium">Returns &amp; Orders</Link></li>
                <li><Link href="/messages" className="text-slate-700 hover:text-amber-600 font-medium">Customer Support</Link></li>
                <li><Link href="/orders" className="text-slate-700 hover:text-amber-600 font-medium">Track Order</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <Link
        href="/messages"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-transparent text-slate-700 transition-all hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200"
        aria-label="Messages & Notifications"
      >
        <i className="fa-regular fa-bell text-lg" />
      </Link>

      {/* Cart Button */}
      <Link
        href={cartHref}
        id="cart-button"
        className={`border border-transparent px-3 py-1.5 rounded-xl transition-all flex items-center gap-2.5 whitespace-nowrap text-slate-800 hover:bg-amber-50/70 hover:border-amber-200 ${
          loggedIn ? "" : "opacity-80 hover:opacity-100"
        }`}
      >
        <div className="relative">
          <i className="fa-solid fa-shopping-cart text-xl text-slate-800" />
        </div>
        <div className="flex flex-col items-start leading-tight">
          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Cart</span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-amber-400 to-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-slate-950 shadow-xs">
            <span>{`P:${productCartCount}`}</span>
            <span className="text-slate-700">|</span>
            <span>{`S:${serviceCartCount}`}</span>
          </span>
        </div>
      </Link>
    </div>
  );
}
