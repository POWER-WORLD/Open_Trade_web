"use client";

import type { ServicePlan } from "@/hooks/useServiceDetail";

type ServicePackagesProps = {
  plans: ServicePlan[];
  selectedPlanId: string;
  onSelectPlan: (id: string) => void;
};

export function ServicePackages({ plans, selectedPlanId, onSelectPlan }: ServicePackagesProps) {
  if (plans.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Service Packages</h3>
          <p className="text-sm text-slate-600">Choose the plan that matches your timeline and budget.</p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {plans.map((plan) => {
          const isSelected = plan.id === selectedPlanId;

          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => onSelectPlan(plan.id)}
              className={`rounded-xl border p-4 text-left transition ${isSelected ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-slate-200 bg-white hover:border-slate-300"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-base font-semibold text-slate-900">{plan.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{plan.subtitle}</p>
                </div>
                {plan.recommended ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Recommended</span> : null}
              </div>

              <p className="mt-3 text-2xl font-bold text-slate-900">{plan.priceLabel}</p>
              <p className="text-xs text-slate-500">{plan.durationLabel}</p>

              <ul className="mt-3 space-y-1.5">
                {plan.features.map((feature, index) => (
                  <li key={`${plan.id}-${index}`} className="flex items-start gap-2 text-xs text-slate-600">
                    <i className="fa-solid fa-check mt-0.5 text-emerald-500" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>
    </section>
  );
}
