"use client";

import { memo, useCallback, useId, useMemo, useRef, useState } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

type ServiceDetailsTabsProps = {
  description: string;
  includedItems: string[];
  requirements: string[];
  processSteps: string[];
};

type ServiceTabKey = "description" | "included" | "requirements" | "process";

interface TabDefinition {
  key: ServiceTabKey;
  label: string;
  icon: string;
  badge?: number;
}

export const ServiceDetailsTabs = memo(function ServiceDetailsTabs({
  description,
  includedItems,
  requirements,
  processSteps,
}: ServiceDetailsTabsProps) {
  const [activeTab, setActiveTab] = useState<ServiceTabKey>("description");
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const uniqueId = useId();

  const tabs: TabDefinition[] = useMemo(
    () => [
      {
        key: "description",
        label: "Overview",
        icon: "fa-solid fa-align-left",
      },
      {
        key: "included",
        label: "What's Included",
        icon: "fa-solid fa-circle-check",
        badge: includedItems.length > 0 ? includedItems.length : undefined,
      },
      {
        key: "requirements",
        label: "Requirements",
        icon: "fa-solid fa-clipboard-list",
        badge: requirements.length > 0 ? requirements.length : undefined,
      },
      {
        key: "process",
        label: "Service Workflow",
        icon: "fa-solid fa-timeline",
        badge: processSteps.length > 0 ? processSteps.length : undefined,
      },
    ],
    [includedItems.length, processSteps.length, requirements.length],
  );

  // WAI-ARIA Keyboard Navigation across tabs
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent, index: number) => {
      let targetIndex: number | null = null;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        targetIndex = (index + 1) % tabs.length;
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        targetIndex = (index - 1 + tabs.length) % tabs.length;
      } else if (event.key === "Home") {
        event.preventDefault();
        targetIndex = 0;
      } else if (event.key === "End") {
        event.preventDefault();
        targetIndex = tabs.length - 1;
      }

      if (targetIndex !== null) {
        const targetTab = tabs[targetIndex];
        if (targetTab) {
          setActiveTab(targetTab.key);
          const button = tabListRef.current?.querySelector<HTMLButtonElement>(`#tab-${uniqueId}-${targetTab.key}`);
          button?.focus();
        }
      }
    },
    [tabs, uniqueId],
  );

  return (
    <section
      aria-label="Service detailed breakdown and procedures"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      {/* ── Accessible WAI-ARIA Tablist ── */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-label="Service Details Tabs"
        className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3"
      >
        {tabs.map((tab, index) => {
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              role="tab"
              id={`tab-${uniqueId}-${tab.key}`}
              aria-selected={isSelected}
              aria-controls={`tabpanel-${uniqueId}-${tab.key}`}
              tabIndex={isSelected ? 0 : -1}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                isSelected
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100/80 text-slate-700 hover:bg-slate-200 hover:text-slate-900"
              }`}
            >
              <AppIcon name={`${tab.icon} text-xs ${isSelected ? "text-amber-400" : "text-slate-500"}`} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold ${
                    isSelected ? "bg-slate-800 text-amber-300" : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Tab Panels ── */}
      <div className="pt-5">
        {/* Description Panel */}
        <div
          role="tabpanel"
          id={`tabpanel-${uniqueId}-description`}
          aria-labelledby={`tab-${uniqueId}-description`}
          tabIndex={0}
          hidden={activeTab !== "description"}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
        >
          {activeTab === "description" && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Service Scope & Description</h3>
              {description ? (
                <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                  {description}
                </p>
              ) : (
                <p className="text-sm italic text-slate-500">No extended description provided for this service.</p>
              )}
            </div>
          )}
        </div>

        {/* Included Items Panel */}
        <div
          role="tabpanel"
          id={`tabpanel-${uniqueId}-included`}
          aria-labelledby={`tab-${uniqueId}-included`}
          tabIndex={0}
          hidden={activeTab !== "included"}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
        >
          {activeTab === "included" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 sm:text-lg">What&apos;s Included</h3>
                <p className="text-xs text-slate-500">Deliverables and coverage included in this service package.</p>
              </div>

              {includedItems.length > 0 ? (
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {includedItems.map((item, index) => (
                    <li
                      key={`${item}-${index}`}
                      className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-emerald-50/30 p-3.5 text-sm text-slate-800 transition hover:border-emerald-300"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <AppIcon name="check" className="text-[11px]" />
                      </span>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  Standard deliverables as described in package details.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Requirements Panel */}
        <div
          role="tabpanel"
          id={`tabpanel-${uniqueId}-requirements`}
          aria-labelledby={`tab-${uniqueId}-requirements`}
          tabIndex={0}
          hidden={activeTab !== "requirements"}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
        >
          {activeTab === "requirements" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Customer Pre-requisites</h3>
                <p className="text-xs text-slate-500">Items or preparation required from your end before service begins.</p>
              </div>

              {requirements.length > 0 ? (
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {requirements.map((item, index) => (
                    <li
                      key={`${item}-${index}`}
                      className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 text-sm text-slate-800 transition hover:border-slate-300"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                        <AppIcon name="circle-exclamation" className="text-[11px]" />
                      </span>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  No special pre-requisites required. The provider will bring all necessary equipment.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Process Steps Panel */}
        <div
          role="tabpanel"
          id={`tabpanel-${uniqueId}-process`}
          aria-labelledby={`tab-${uniqueId}-process`}
          tabIndex={0}
          hidden={activeTab !== "process"}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
        >
          {activeTab === "process" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Step-by-Step Workflow</h3>
                <p className="text-xs text-slate-500">How the job is executed from initial booking to completion.</p>
              </div>

              {processSteps.length > 0 ? (
                <ol className="space-y-3">
                  {processSteps.map((step, index) => (
                    <li
                      key={`${step}-${index}`}
                      className="flex items-start gap-3.5 rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 text-sm text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-xs font-extrabold text-slate-950 shadow-xs">
                        {index + 1}
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <p className="leading-relaxed font-medium">{step}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  Service will proceed in standard phases: Consultation, Execution, Review & Completion.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
});

ServiceDetailsTabs.displayName = "ServiceDetailsTabs";
