"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { CircularSpinner } from "@/components/ui/SkeletonLoader";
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
    <nav id="navbar-row-2" className="sticky top-0 z-50 bg-dark-secondary py-2 text-white shadow-lg lg:py-1.5">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-2.5 px-3 md:px-4 lg:flex-nowrap lg:gap-3 lg:px-5 xl:px-6">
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
          <Link href="/" className="text-xl font-bold text-primary transition-colors hover:text-primary-dark sm:text-2xl lg:text-[1.6rem]">
            openedtrade
          </Link>
        </div>
        <Link href={addressHref} className="flex max-w-[170px] items-center gap-2 rounded border border-transparent px-2 py-1 text-left transition-all hover:border-white" aria-label="Delivery address">
          <span aria-hidden="true" className="text-sm leading-none">🇮🇳</span>
          <div className="leading-tight">
            <div className="text-[10px] text-gray-300">Deliver to</div>
            <div className="flex items-center gap-1.5 text-xs font-semibold sm:text-sm">
              <span className="truncate">{deliveryLabel}</span>
            </div>
          </div>
        </Link>
      </div>
      <div className="flex lg:hidden items-center space-x-4">
        <Link href="/messages" className="hover:text-primary transition-colors" aria-label="Notifications">
          <i className="fa-regular fa-bell text-xl" />
        </Link>
        <Link href={cartHref} className="inline-flex items-center gap-1.5 whitespace-nowrap hover:text-primary transition-colors" aria-label="Cart">
          <i className="fa-solid fa-shopping-cart text-xl" />
          <span className="inline-flex flex-col items-center rounded bg-primary px-1.5 py-[1px] text-[9px] font-bold leading-none text-dark-bg">
            <span>{`P:${productCartCount}`}</span>
            <span>{`S:${serviceCartCount}`}</span>
          </span>
        </Link>
        <button type="button" className="text-xl" onClick={onOpenMobileMenu} aria-label="Open menu">
          <i className="fa-solid fa-bars" />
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
      <div className="flex w-full rounded-md border border-gray-400 overflow-hidden focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/50 transition-all bg-white">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="hidden min-w-[120px] cursor-pointer border-r border-gray-300 bg-gray-100 px-2 py-1.5 text-base text-gray-600 hover:bg-gray-200 focus:outline-none sm:block sm:text-sm"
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
          className="flex-grow px-2.5 py-1.5 text-base text-gray-900 focus:outline-none sm:px-3 sm:text-sm"
          placeholder="Search products, shops, services..."
          aria-label="Search"
        />
        <button
          type="submit"
          disabled={isSearching}
          className="bg-primary px-3 py-1.5 text-dark-bg transition-colors hover:bg-primary-dark sm:px-4 cursor-pointer disabled:opacity-75 flex items-center justify-center min-w-[42px]"
          aria-label="Submit search"
        >
          {isSearching ? <CircularSpinner sizeClass="h-4 w-4" /> : <i className="fa-solid fa-magnifying-glass" />}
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
    <div className="hidden items-center space-x-4 lg:flex xl:space-x-5">
      <div id="account-dropdown" className="relative group">
        <button type="button" className="border border-transparent hover:border-white px-3 py-2 rounded transition-all flex items-center space-x-2" aria-label="Account and lists">
          <i className="fa-regular fa-user text-xl" />
          <div className="text-left">
            <div className="text-xs">{loggedIn ? `Hello, ${greetingName}` : "Login / Signup"}</div>
            <div className="font-bold flex items-center text-sm">
              Account &amp; Lists
              <i className="fa-solid fa-caret-down ml-1" />
            </div>
          </div>
        </button>
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-lg bg-white text-gray-800 shadow-2xl opacity-0 invisible transition-all duration-200 group-hover:visible group-hover:opacity-100">
          <div className="p-4 border-b">
            {loggedIn ? (
              <p className="text-sm text-center text-slate-700">Signed in as <span className="font-semibold">{userDisplayName}</span></p>
            ) : (
              <>
                <Link href="/login" className="w-full bg-primary hover:bg-primary-dark text-white py-2 rounded-md font-semibold transition-all inline-block text-center">
                  Sign In
                </Link>
                <div className="text-sm mt-2 text-center">
                  New customer? <Link href="/signup" className="text-blue-600 hover:text-primary">Start here</Link>
                </div>
              </>
            )}
          </div>
          <div className="p-4 grid grid-cols-2 gap-4 border-b">
            <div>
              <h4 className="font-bold mb-2 text-sm">Your Account</h4>
              <ul className="space-y-1 text-sm">
                <li><Link href="/profile" className="hover:text-primary hover:underline">My Profile</Link></li>
                <li><Link href="/shops" className="hover:text-primary hover:underline">Buyer Dashboard</Link></li>
                <li><Link href="/addresses" className="hover:text-primary hover:underline">Address Management</Link></li>
                <li><Link href="/settings" className="hover:text-primary hover:underline">Account Settings</Link></li>
                {loggedIn ? (
                  <li>
                    <button type="button" onClick={handleLogout} className="hover:text-primary hover:underline">
                      Logout
                    </button>
                  </li>
                ) : (
                  <li><Link href="/login" className="hover:text-primary hover:underline">Login</Link></li>
                )}
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-2 text-sm">Seller Options</h4>
              <ul className="space-y-1 text-sm">
                <li><Link href="#" className="hover:text-primary hover:underline">Seller Dashboard</Link></li>
                <li><Link href="#" className="hover:text-primary hover:underline">Switch to Seller</Link></li>
                <li><Link href="#" className="hover:text-primary hover:underline">Start Selling</Link></li>
              </ul>
            </div>
          </div>
          <div className="p-4">
            <h4 className="mb-2 text-sm font-bold">Quick Access</h4>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <li><Link href="/wishlist" className="hover:text-primary hover:underline">Watchlist</Link></li>
              <li><Link href="/orders" className="hover:text-primary hover:underline">Returns &amp; Orders</Link></li>
              <li><Link href="/messages" className="hover:text-primary hover:underline">Customer Service</Link></li>
              <li><Link href="/orders" className="hover:text-primary hover:underline">Track Order</Link></li>
            </ul>
          </div>
        </div>
      </div>

      <Link href="/messages" className="border border-transparent hover:border-white px-3 py-2 rounded transition-all" aria-label="Messages">
        <i className="fa-regular fa-bell text-lg" />
      </Link>

      <Link
        href={cartHref}
        id="cart-button"
        className={`border border-transparent px-3 py-2 rounded transition-all flex items-center gap-2 whitespace-nowrap ${
          loggedIn ? "hover:border-white" : "opacity-70 hover:border-white hover:opacity-100"
        }`}
      >
        <i className="fa-solid fa-shopping-cart text-xl" />
        <span className="inline-flex flex-col rounded bg-primary/90 px-1.5 py-0.5 text-[10px] font-bold leading-none text-dark-bg tracking-wide">
          <span>{`P: ${productCartCount}`}</span>
          <span>{`S: ${serviceCartCount}`}</span>
        </span>
      </Link>
    </div>
  );
}
