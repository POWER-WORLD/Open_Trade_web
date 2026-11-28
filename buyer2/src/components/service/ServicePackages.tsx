"use client";

import { memo, useCallback, useRef } from "react";
import type { ServicePlan } from "@/hooks/useServiceDetail";
import { AppIcon } from "@/components/ui/AppIcon";

type ServicePackagesProps = {
  plans: ServicePlan[];
  selectedPlanId: string;
  onSelectPlan: (id: string) => void;
};

export const ServicePackages = memo(function ServicePackages({ plans, selectedPlanId, onSelectPlan }: ServicePackagesProps) {
  const radioGroupRef = useRef<HTMLDivElement | null>(null);

  // Keyboard navigation for radio group
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent, index: number) => {
      let nextIndex: number | null = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        nextIndex = (index + 1) % plans.length;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        nextIndex = (index - 1 + plans.length) % plans.length;
      }

      if (nextIndex !== null) {
        const targetPlan = plans[nextIndex];
        if (targetPlan) {
          onSelectPlan(targetPlan.id);
          const button = radioGroupRef.current?.querySelector<HTMLButtonElement>(`[data-plan-id="${targetPlan.id}"]`);
          button?.focus();
        }
      }
    },
    [onSelectPlan, plans],
  );

  if (plans.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Service packages selection"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900 sm:text-lg">
            Choose Your Service Plan
          </h3>
          <p className="text-xs text-slate-500">
            Select a tier tailored to your project timeline and requirements.
          </p>
        </div>
      </div>

      <div
        ref={radioGroupRef}
        role="radiogroup"
        aria-label="Available Service Packages"
        className="grid gap-3 lg:grid-cols-3"
      >
        {plans.map((plan, index) => {
          const isSelected = plan.id === selectedPlanId;

          return (
            <button
              key={plan.id}
              role="radio"
              aria-checked={isSelected}
              data-plan-id={plan.id}
              tabIndex={isSelected ? 0 : -1}
              type="button"
              onClick={() => onSelectPlan(plan.id)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`relative flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                isSelected
                  ? "border-primary bg-orange-50/50 shadow-md ring-2 ring-primary/20 scale-[1.01]"
                  : "border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-base font-extrabold text-slate-900">{plan.name}</p>
                    {plan.subtitle && (
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{plan.subtitle}</p>
                    )}
                  </div>
                  {plan.recommended && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800 border border-emerald-200">
                      Recommended
                    </span>
                  )}
                </div>

                <div className="mt-3.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-black text-slate-900">{plan.priceLabel}</span>
                  {plan.durationLabel && (
                    <span className="text-xs text-slate-500">/ {plan.durationLabel}</span>
                  )}
                </div>

                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  {plan.features.map((feature, fIndex) => (
                    <li
                      key={`${plan.id}-${fIndex}`}
                      className="flex items-start gap-2 text-xs text-slate-700 leading-snug"
                    >
                      <AppIcon name="check" className="mt-0.5 text-[11px] text-emerald-600 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100/80 flex items-center justify-between">
                <span className={`text-xs font-bold ${isSelected ? "text-primary" : "text-slate-500"}`}>
                  {isSelected ? "Selected Plan" : "Select this plan"}
                </span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors ${
                    isSelected
                      ? "border-primary bg-primary text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {isSelected && <AppIcon name="check" className="text-[10px]" />}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
});

ServicePackages.displayName = "ServicePackages";
