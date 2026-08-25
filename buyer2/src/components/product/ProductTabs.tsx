"use client";

import { useState } from "react";

type ProductTabsProps = {
  description: string;
  specifications: Array<{ label: string; value: string }>;
  features: string[];
};

type ProductTab = "description" | "specifications" | "features";

const tabLabelMap: Record<ProductTab, string> = {
  description: "Description",
  specifications: "Specifications",
  features: "Features",
};

export function ProductTabs({ description, specifications, features }: ProductTabsProps) {
  const [activeTab, setActiveTab] = useState<ProductTab>("description");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(Object.keys(tabLabelMap) as ProductTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${activeTab === tab ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            {tabLabelMap[tab]}
          </button>
        ))}
      </div>

      {activeTab === "description" ? <div className="prose prose-sm max-w-none text-sm leading-7 text-slate-700" dangerouslySetInnerHTML={{ __html: description }} /> : null}

      {activeTab === "specifications" ? (
        <dl className="grid gap-3 sm:grid-cols-2">
          {specifications.map((spec) => (
            <div key={spec.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <dt className="text-xs uppercase tracking-wide text-slate-500">{spec.label}</dt>
              <dd className="mt-1 text-sm font-medium text-slate-800">{spec.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {activeTab === "features" ? (
        <ul className="space-y-2">
          {features.map((feature, index) => (
            <li key={`${feature}-${index}`} className="flex items-start gap-2 text-sm text-slate-700">
              <i className="fa-solid fa-check mt-1 text-emerald-500" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
