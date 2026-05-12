import type { ReactNode } from "react";
import { ShieldCheck, Truck, Wrench } from "lucide-react";

import { APP_NAME, BRAND_REGION } from "@/constants/brand";
import { Card } from "@/components/ui/Card";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[color:var(--color-ops-950)]">
      <div className="ops-grid ops-gradient min-h-screen px-5 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 lg:flex-row">
          <section className="flex flex-1 flex-col justify-between gap-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">{BRAND_REGION}</p>
              <h1 className="mt-4 text-3xl font-semibold text-slate-100 sm:text-4xl">
                {APP_NAME} Operations Hub
              </h1>
              <p className="mt-4 max-w-xl text-sm text-slate-400">
                Unified command center for delivery agents and service executors. Track assignments, update
                progress, and close tasks with precision.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="bg-[color:var(--color-ops-900)]/70">
                <div className="flex items-center gap-3 text-slate-200">
                  <div className="rounded-2xl bg-emerald-500/15 p-2 text-emerald-300">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Delivery Control</p>
                    <p className="text-xs text-slate-400">Live route and drop-off updates.</p>
                  </div>
                </div>
              </Card>
              <Card className="bg-[color:var(--color-ops-900)]/70">
                <div className="flex items-center gap-3 text-slate-200">
                  <div className="rounded-2xl bg-amber-500/15 p-2 text-amber-300">
                    <Wrench className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Service Execution</p>
                    <p className="text-xs text-slate-400">On-site progress and closure proof.</p>
                  </div>
                </div>
              </Card>
              <Card className="bg-[color:var(--color-ops-900)]/70 sm:col-span-2">
                <div className="flex items-center gap-3 text-slate-200">
                  <div className="rounded-2xl bg-sky-500/15 p-2 text-sky-300">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Verified access only</p>
                    <p className="text-xs text-slate-400">Accounts are created and managed by admins.</p>
                  </div>
                </div>
              </Card>
            </div>
          </section>

          <section className="w-full max-w-xl">
            <div className="glass-panel rounded-[var(--radius-xl)] p-6 shadow-[0_30px_60px_rgba(2,6,23,0.4)]">
              {children}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
