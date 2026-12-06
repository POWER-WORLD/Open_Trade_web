"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LogIn,
  Menu,
  Search,
  Truck,
  UserPlus,
  Wrench,
  X,
} from "lucide-react";

import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import { APP_NAME } from "@/constants/brand";
import { ROUTES } from "@/constants/routes";
import type { PortalRole } from "@/lib/domain";
import { cn } from "@/lib/utils";

interface AuthNavItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon: React.ComponentType<{ className?: string }>;
  readonly isMatch: (pathname: string | null) => boolean;
}

const AUTH_NAV_ITEMS: readonly AuthNavItem[] = [
  {
    id: "nav-sign-in",
    label: "Sign In",
    href: ROUTES.login,
    icon: LogIn,
    isMatch: (pathname) => pathname === "/login" || pathname === "/",
  },
  {
    id: "nav-delivery-portal",
    label: "Delivery Portal",
    href: "/login/delivery",
    icon: Truck,
    isMatch: (pathname) => pathname?.startsWith("/login/delivery") ?? false,
  },
  {
    id: "nav-executor-portal",
    label: "Service Portal",
    href: "/login/executor",
    icon: Wrench,
    isMatch: (pathname) => pathname?.startsWith("/login/executor") ?? false,
  },
  {
    id: "nav-register",
    label: "Apply / Register",
    href: ROUTES.register,
    icon: UserPlus,
    isMatch: (pathname) => pathname === "/register" || pathname === "/apply",
  },
  {
    id: "nav-track",
    label: "Track Status",
    href: ROUTES.track,
    icon: Search,
    isMatch: (pathname) => pathname === "/track",
  },
];

const getNavLinkClass = (isActive: boolean) =>
  cn(
    "flex flex-shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:text-sm",
    isActive
      ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
      : "border-slate-200/90 bg-slate-50/80 text-slate-700 hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-950"
  );

export default function AuthHeader({
  initialPortalRole = null,
}: {
  initialPortalRole?: PortalRole | null;
}) {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const portalRole: PortalRole | null =
    pathname?.startsWith("/login/executor")
      ? "service-executor"
      : pathname?.startsWith("/login/delivery")
        ? "delivery-agent"
        : initialPortalRole;

  const drawerLabel =
    portalRole === "service-executor"
      ? "Service Specialist"
      : portalRole === "delivery-agent"
        ? "Delivery Fleet"
        : APP_NAME;

  return (
    <>
      <header
        role="banner"
        className={cn(
          "sticky top-0 z-50 border-b border-gray-200/80 bg-white/95 text-slate-800 backdrop-blur-md transition-shadow duration-200",
          isScrolled ? "shadow-md" : "shadow-xs"
        )}
      >
        <nav
          aria-label="Primary workforce navigation"
          className="mx-auto flex max-w-[1920px] items-center justify-between gap-4 px-3 py-2.5 md:px-4 lg:px-5 xl:px-6"
        >
          <OpenedTradeLogo size="md" href={ROUTES.login} />

          {/* Inline Primary Navigation Links on Desktop */}
          <div className="hidden items-center gap-2 lg:flex">
            {AUTH_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.isMatch(pathname);
              return (
                <Link
                  key={item.id}
                  id={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={getNavLinkClass(isActive)}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5",
                      isActive ? "text-slate-950" : "text-slate-500"
                    )}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-amber-50 hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 lg:hidden"
            aria-label="Open mobile navigation menu"
            aria-haspopup="dialog"
            aria-expanded={mobileMenuOpen}
            aria-controls="auth-mobile-drawer"
          >
            <Menu className="h-5 w-5" />
          </button>
        </nav>
      </header>

      {/* Mobile Drawer */}
      <div
        id="auth-mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation menu"
        className={cn("fixed inset-0 z-[70] lg:hidden", mobileMenuOpen ? "block" : "hidden")}
      >
        <button
          type="button"
          className="absolute inset-0 h-full w-full bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close mobile navigation menu"
        />
        <div className="relative flex h-full w-[86%] max-w-[360px] flex-col justify-between overflow-y-auto bg-white shadow-2xl">
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <OpenedTradeLogo size="sm" href="" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50 hover:text-amber-700"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-3 text-slate-950">
              <p className="text-sm font-black">{drawerLabel}</p>
            </div>

            <div className="space-y-1.5 p-4">
              {AUTH_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.isMatch(pathname);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-bold transition-colors",
                      isActive
                        ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                        : "border-transparent text-slate-700 hover:border-amber-200 hover:bg-amber-50/70 hover:text-amber-950"
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4", isActive ? "text-slate-950" : "text-amber-500")}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200 bg-slate-50 px-5 py-3.5 text-xs text-slate-500">
            OpenedTrade Workforce Operations
          </div>
        </div>
      </div>
    </>
  );
}
