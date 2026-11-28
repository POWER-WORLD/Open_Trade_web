"use client";

import { memo, useCallback, useId, useMemo, useRef, useState } from "react";
import { AppIcon } from "@/components/ui/AppIcon";

type ProductTabsProps = {
  description: string;
  specifications: Array<{ label: string; value: string }>;
  features: string[];
};

type ProductTabKey = "description" | "specifications" | "features";

interface TabDefinition {
  key: ProductTabKey;
  label: string;
  icon: string;
  badge?: number;
}

export const ProductTabs = memo(function ProductTabs({ description, specifications, features }: ProductTabsProps) {
  const [activeTab, setActiveTab] = useState<ProductTabKey>("description");
  const [specQuery, setSpecQuery] = useState("");
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const uniqueId = useId();

  const tabs: TabDefinition[] = useMemo(
    () => [
      {
        key: "description",
        label: "Description",
        icon: "fa-solid fa-align-left",
      },
      {
        key: "specifications",
        label: "Specifications",
        icon: "fa-solid fa-list-check",
        badge: specifications.length > 0 ? specifications.length : undefined,
      },
      {
        key: "features",
        label: "Key Features",
        icon: "fa-solid fa-star",
        badge: features.length > 0 ? features.length : undefined,
      },
    ],
    [features.length, specifications.length],
  );

  // Filtered specifications for quick in-tab search
  const filteredSpecs = useMemo(
    () =>
      specifications.filter(
        (spec) =>
          spec.label.toLowerCase().includes(specQuery.toLowerCase()) ||
          spec.value.toLowerCase().includes(specQuery.toLowerCase()),
      ),
    [specQuery, specifications],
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
      aria-label="Product detailed specifications and features"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      {/* ── Accessible WAI-ARIA Tablist ── */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-label="Product Information Tabs"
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
              <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Detailed Description</h3>
              {description ? (
                <div
                  className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-700 space-y-3"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
              ) : (
                <p className="text-sm italic text-slate-500">No extended description provided for this product.</p>
              )}
            </div>
          )}
        </div>

        {/* Specifications Panel */}
        <div
          role="tabpanel"
          id={`tabpanel-${uniqueId}-specifications`}
          aria-labelledby={`tab-${uniqueId}-specifications`}
          tabIndex={0}
          hidden={activeTab !== "specifications"}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
        >
          {activeTab === "specifications" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Technical Specifications</h3>
                  <p className="text-xs text-slate-500">Full verified specifications and dimensions.</p>
                </div>

                {specifications.length > 4 && (
                  <div className="relative w-full sm:w-64">
                    <AppIcon name="magnifying-glass" className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
                    <input
                      type="text"
                      value={specQuery}
                      onChange={(e) => setSpecQuery(e.target.value)}
                      placeholder="Search specs..."
                      aria-label="Filter specifications"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                )}
              </div>

              {filteredSpecs.length > 0 ? (
                <dl className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredSpecs.map((spec, idx) => (
                    <div
                      key={`${spec.label}-${idx}`}
                      className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {spec.label}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-900 break-words">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  {specQuery ? "No specifications matching your filter." : "No specifications listed."}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Features Panel */}
        <div
          role="tabpanel"
          id={`tabpanel-${uniqueId}-features`}
          aria-labelledby={`tab-${uniqueId}-features`}
          tabIndex={0}
          hidden={activeTab !== "features"}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
        >
          {activeTab === "features" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 sm:text-lg">Key Features & Highlights</h3>
                <p className="text-xs text-slate-500">Distinctive capabilities and manufacturer highlights.</p>
              </div>

              {features.length > 0 ? (
                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {features.map((feature, index) => (
                    <li
                      key={`${feature}-${index}`}
                      className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5 text-sm text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                        <AppIcon name="check" className="text-[11px]" />
                      </span>
                      <span className="leading-snug">{feature}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  No highlighted features listed.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
});

ProductTabs.displayName = "ProductTabs";
