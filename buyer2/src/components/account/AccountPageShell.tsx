"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { memo, type ReactNode } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

type AccountPageShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

const ACCOUNT_NAV_ITEMS = [
  {
    href: "/profile",
    label: "Profile",
    icon: "fa-regular fa-id-card",
  },
  {
    href: "/addresses",
    label: "Addresses",
    icon: "fa-solid fa-location-dot",
  },
  {
    href: "/cart",
    label: "Cart",
    icon: "fa-solid fa-cart-shopping",
  },
  {
    href: "/wishlist",
    label: "Watchlist",
    icon: "fa-regular fa-heart",
  },
  {
    href: "/orders",
    label: "Orders",
    icon: "fa-solid fa-box-open",
  },
  {
    href: "/messages",
    label: "Messages",
    icon: "fa-solid fa-headset",
  },
  {
    href: "/notifications",
    label: "Notifications",
    icon: "fa-regular fa-bell",
  },
  {
    href: "/inquiries",
    label: "Inquiries",
    icon: "fa-regular fa-circle-question",
  },
  {
    href: "/settings",
    label: "Account Settings",
    icon: "fa-solid fa-sliders",
  },
];

export const AccountPageShell = memo(function AccountPageShell({ title, subtitle, children }: AccountPageShellProps) {
  const pathname = usePathname();

  return (
    <section className="mx-auto w-full max-w-[1920px] px-3 py-6 sm:px-4 lg:px-5 xl:px-6">
      <header className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-6 text-slate-950 sm:px-7 sm:py-7 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-900">Buyer Account Center</p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-1 max-w-2xl text-slate-900 text-sm sm:text-base">{subtitle}</p>
        </div>

        <nav aria-label="Account pages" className="flex flex-wrap gap-2 border-t border-slate-200 bg-slate-50 p-3 sm:p-4">
          {ACCOUNT_NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? "border-transparent bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-bold shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900 font-semibold"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                <AppIcon name={item.icon} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <div className="mt-5">{children}</div>
    </section>
  );
});

AccountPageShell.displayName = "AccountPageShell";