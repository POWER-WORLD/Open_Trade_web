import type { ReactNode } from "react";
import Link from "next/link";
import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import { AppIcon } from "@/components/ui/AppIcon";

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_#fef3c7_0%,_#ffffff_45%,_#f8fafc_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -left-16 top-14 h-48 w-48 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-60 w-60 rounded-full bg-orange-400/15 blur-3xl" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-7 lg:flex-row lg:items-stretch lg:gap-10">
        <section className="hidden lg:flex lg:w-[48%] lg:flex-col lg:justify-between lg:rounded-3xl lg:border lg:border-amber-200/60 lg:bg-white/85 lg:p-8 lg:shadow-xl lg:backdrop-blur">
          <div>
            <div className="mb-6">
              <OpenedTradeLogo size="lg" showTagline />
            </div>
            <h1 className="mt-4 text-3xl font-black leading-tight text-slate-900 sm:text-4xl">
              Welcome to your verified marketplace.
            </h1>
            <p className="mt-3 max-w-md text-sm font-medium text-slate-600 leading-relaxed">
              Discover trusted shops, global products, freelance specialists, and top-rated local service providers in one buyer-first experience.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AppIcon name="store" />
              </div>
              <p className="text-sm font-medium text-slate-700">Shop from verified stores and curated collections.</p>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AppIcon name="shield-heart" />
              </div>
              <p className="text-sm font-medium text-slate-700">Secure checkout and transparent order tracking.</p>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AppIcon name="bolt" />
              </div>
              <p className="text-sm font-medium text-slate-700">Fast access to deals, trending products, and services.</p>
            </div>
          </div>
        </section>

        <section className="w-full lg:flex-1">
          <div className="mb-4 flex items-center justify-between lg:justify-end">
            <div className="lg:hidden">
              <OpenedTradeLogo size="md" />
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-2xs transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
            >
              <AppIcon name="house" />
              Home
            </Link>
          </div>

          <div className="w-full max-w-xl">{children}</div>
        </section>
      </div>
    </main>
  );
}
