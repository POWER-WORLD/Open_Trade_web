import type { ReactNode } from "react";
import Link from "next/link";

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_#fef3c7_0%,_#f8fafc_32%,_#e2e8f0_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute -left-16 top-14 h-44 w-44 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-56 w-56 rounded-full bg-dark-secondary/20 blur-3xl" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-7 lg:flex-row lg:items-stretch lg:gap-10">
        <section className="hidden lg:flex lg:w-[48%] lg:flex-col lg:justify-between lg:rounded-3xl lg:border lg:border-slate-200/70 lg:bg-white/75 lg:p-8 lg:shadow-xl lg:backdrop-blur">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">openedtrade Buyer</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight text-slate-900">Welcome back to your marketplace.</h1>
            <p className="mt-4 max-w-md text-sm text-slate-600">
              Discover trusted shops, premium products, and top-rated service providers in one buyer-first experience.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
              <i className="fa-solid fa-store text-primary" />
              <p className="text-sm text-slate-700">Shop from verified stores and curated collections.</p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
              <i className="fa-solid fa-shield-heart text-primary" />
              <p className="text-sm text-slate-700">Secure checkout and transparent order tracking.</p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
              <i className="fa-solid fa-bolt text-primary" />
              <p className="text-sm text-slate-700">Fast access to deals, trending products, and services.</p>
            </div>
          </div>
        </section>

        <section className="w-full lg:flex-1">
          <div className="mb-4 flex items-center justify-between">
            <Link href="/" className="text-2xl font-extrabold text-primary transition hover:text-primary-dark">
              openedtrade
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
            >
              <i className="fa-solid fa-house" />
              Home
            </Link>
          </div>

          <div className="w-full max-w-xl">{children}</div>
        </section>
      </div>
    </main>
  );
}