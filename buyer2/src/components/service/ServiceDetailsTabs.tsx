"use client";

import { useState } from "react";

type ServiceDetailsTabsProps = {
  description: string;
  includedItems: string[];
  requirements: string[];
  processSteps: string[];
};

type ServiceTab = "description" | "included" | "requirements" | "process";

const tabLabel: Record<ServiceTab, string> = {
  description: "Description",
  included: "What's Included",
  requirements: "Requirements",
  process: "Service Process",
};

export function ServiceDetailsTabs({ description, includedItems, requirements, processSteps }: ServiceDetailsTabsProps) {
  const [activeTab, setActiveTab] = useState<ServiceTab>("description");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(Object.keys(tabLabel) as ServiceTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${activeTab === tab ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs" : "bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-800"}`}
          >
            {tabLabel[tab]}
          </button>
        ))}
      </div>

      {activeTab === "description" ? <p className="text-sm leading-7 text-slate-700">{description}</p> : null}

      {activeTab === "included" ? (
        <ul className="space-y-2">
          {includedItems.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-start gap-2 text-sm text-slate-700">
              <i className="fa-solid fa-check mt-1 text-emerald-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {activeTab === "requirements" ? (
        <ul className="space-y-2">
          {requirements.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-start gap-2 text-sm text-slate-700">
              <i className="fa-solid fa-clipboard-list mt-1 text-slate-500" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {activeTab === "process" ? (
        <ol className="space-y-2">
          {processSteps.map((step, index) => (
            <li key={`${step}-${index}`} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-xs font-bold text-slate-950">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
