"use client";

import type { Dispatch, SetStateAction } from "react";
import { useMemo, useState } from "react";

import { SidebarItem } from "@/components/layout/sidebar/SidebarItem";
import { SidebarSection } from "@/components/layout/sidebar/SidebarSection";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { AppIcon } from "@/components/ui/AppIcon";

type ServiceProviderCategoryGroup = {
  group: string;
  categories: string[];
};

type ProviderTypeOption = {
  key: string;
  label: string;
  icon: string;
};

type ServiceProvidersSidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  serviceGroups?: ServiceProviderCategoryGroup[];
  providerTypes?: ProviderTypeOption[];
  availabilityOptions?: string[];
  experienceOptions?: string[];
  embedded?: boolean;
  spActiveType?: string;
  setSpActiveType?: (val: string) => void;
  spActiveCategory?: string;
  setSpActiveCategory?: (val: string) => void;
  spSearchQuery?: string;
  setSpSearchQuery?: (val: string) => void;
  minRating?: number;
  setMinRating?: Dispatch<SetStateAction<number>>;
};

const SERVICE_GROUPS: ServiceProviderCategoryGroup[] = [
  { group: "Home & Local", categories: ["home_services", "personal_services", "automotive", "salon_spa", "print_shop"] },
  { group: "Professional", categories: ["virtual_assistance", "legal", "healthcare", "seo_specialist"] },
  { group: "Digital & Creative", categories: ["web_development", "graphic_design", "video_editing", "content_writing", "digital_marketing"] },
  { group: "Business", categories: ["event_management", "business_consulting", "startup_consulting", "cloud_services"] },
];

const PROVIDER_TYPES: ProviderTypeOption[] = [
  { key: "all", label: "All Types", icon: "fa-users" },
  { key: "freelancer", label: "Freelancers", icon: "fa-laptop" },
  { key: "agency", label: "Agencies & Companies", icon: "fa-building" },
  { key: "independent", label: "Independent Pros", icon: "fa-user-check" },
];

const AVAILABILITY = ["Available Today", "This Week", "Accepts Emergencies", "Remote / Online"];
const EXPERIENCE = ["Entry Level (< 2 yrs)", "Intermediate (2-5 yrs)", "Expert (5+ yrs)"];

export function ServiceProvidersSidebar({
  isOpen,
  onClose,
  serviceGroups = SERVICE_GROUPS,
  providerTypes = PROVIDER_TYPES,
  availabilityOptions = AVAILABILITY,
  experienceOptions = EXPERIENCE,
  embedded = false,
  spActiveType = "all",
  setSpActiveType,
  spActiveCategory = "all",
  setSpActiveCategory,
  spSearchQuery = "",
  setSpSearchQuery,
  minRating = 0,
  setMinRating,
}: ServiceProvidersSidebarProps) {
  const [minRate, setMinRate] = useState("");
  const [maxRate, setMaxRate] = useState("5000");
  const [distance, setDistance] = useState(25);
  const [availability, setAvailability] = useState<string[]>([]);
  const [experienceLevel, setExperienceLevel] = useState("");

  const safeMaxRate = Number.isNaN(Number(maxRate)) || Number(maxRate) <= 0 ? 5000 : Number(maxRate);

  const hasActiveFilters = useMemo(
    () =>
      spActiveType !== "all" ||
      spActiveCategory !== "all" ||
      Boolean(spSearchQuery) ||
      (minRating !== undefined && minRating > 0) ||
      Boolean(minRate) ||
      maxRate !== "5000" ||
      distance !== 25 ||
      availability.length > 0 ||
      Boolean(experienceLevel),
    [spActiveType, spActiveCategory, spSearchQuery, minRating, minRate, maxRate, distance, availability, experienceLevel],
  );

  const toggleAvailability = (opt: string) => {
    setAvailability((curr) => (curr.includes(opt) ? curr.filter((i) => i !== opt) : [...curr, opt]));
  };

  const clearAll = () => {
    setSpActiveType?.("all");
    setSpActiveCategory?.("all");
    setSpSearchQuery?.("");
    setMinRating?.(0);
    setMinRate("");
    setMaxRate("5000");
    setDistance(25);
    setAvailability([]);
    setExperienceLevel("");
  };

  const content = (
    <>
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {spActiveType !== "all" && (
            <span className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {providerTypes.find((t) => t.key === spActiveType)?.label}
              <button onClick={() => setSpActiveType?.("all")} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
          {spActiveCategory !== "all" && (
            <span className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {spActiveCategory.replace(/_/g, " ")}
              <button onClick={() => setSpActiveCategory?.("all")} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
          {spSearchQuery && (
            <span className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              &quot;{spSearchQuery}&quot;
              <button onClick={() => setSpSearchQuery?.("")} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
          {minRating > 0 && (
            <span className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-300 text-xs px-2.5 py-1 rounded-full font-medium">
              ★ {minRating}+
              <button onClick={() => setMinRating?.(0)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
          {availability.map((option) => (
            <span key={option} className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {option}
              <button onClick={() => toggleAvailability(option)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          ))}
          {experienceLevel && (
            <span className="flex items-center gap-1 bg-orange-50 text-orange-800 border border-orange-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {experienceLevel}
              <button onClick={() => setExperienceLevel("")} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
        </div>
      )}

      <SidebarSection title="Search" icon="fa-solid fa-magnifying-glass">
        <div className="relative">
          <AppIcon name="magnifying-glass" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            value={spSearchQuery}
            onChange={(e) => setSpSearchQuery?.(e.target.value)}
            placeholder="Name, specialty, service..."
            className="w-full rounded-xl border border-gray-200 py-1.5 pl-8 pr-8 text-xs transition-all focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
          {spSearchQuery && (
            <button onClick={() => setSpSearchQuery?.("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" type="button">
              <AppIcon name="times" className="text-xs" />
            </button>
          )}
        </div>
      </SidebarSection>

      <SidebarSection title="Provider Type" icon="fa-solid fa-user-tie">
        <div className="space-y-0.5">
          {providerTypes.map((type) => (
            <button
              key={type.key}
              onClick={() => setSpActiveType?.(type.key)}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-all text-left font-medium ${spActiveType === type.key ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs" : "text-gray-700 hover:bg-amber-50/70 hover:text-amber-800"}`}
              type="button"
            >
              <AppIcon name={`fa-solid ${type.icon} w-4 text-center text-xs`} />
              {type.label}
            </button>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Service Category" icon="fa-solid fa-th-large">
        <div className="space-y-3">
          {serviceGroups.map((group) => (
            <div key={group.group}>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 pl-1">{group.group}</p>
              <div className="flex flex-wrap gap-1">
                {group.categories.map((cat) => {
                  const isActive = spActiveCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSpActiveCategory?.(isActive ? "all" : cat)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-all border ${isActive ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold border-transparent shadow-xs" : "border-gray-200 text-gray-600 hover:border-amber-400 hover:text-amber-800 bg-white"}`}
                      type="button"
                    >
                      {cat.replace(/_/g, " ")}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Minimum Rating" icon="fa-solid fa-star">
        <div className="space-y-0.5">
          {[5, 4, 3].map((stars) => (
            <SidebarItem key={stars} active={minRating === stars} className={minRating === stars ? "bg-amber-50" : ""}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="radio" name="sp-rating" checked={minRating === stars} onChange={() => setMinRating?.(stars)} className="w-4 h-4 accent-amber-500" />
                <span className="flex items-center gap-0.5 text-xs">
                  {Array.from({ length: 5 }, (_, i) => (
                    <AppIcon key={`${stars}-${i}`} name={`fa-${i < stars ? "solid" : "regular"} fa-star text-xs ${i < stars ? "text-amber-400" : "text-gray-300"}`} />
                  ))}
                  <span className="ml-1.5 text-gray-500 text-xs">& Up</span>
                </span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Rate Range ($/hr)" icon="fa-solid fa-dollar-sign" defaultOpen={false}>
        <div className="flex gap-2 mb-2">
          <div className="relative w-1/2">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
            <input type="number" placeholder="Min" value={minRate} onChange={(e) => setMinRate(e.target.value)} className="w-full pl-6 pr-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>
          <div className="relative w-1/2">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
            <input type="number" placeholder="Max" value={maxRate} onChange={(e) => setMaxRate(e.target.value)} className="w-full pl-6 pr-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-amber-400" />
          </div>
        </div>
        <input
          type="range"
          min="10"
          max="5000"
          value={safeMaxRate}
          onChange={(e) => setMaxRate(e.target.value)}
          className="w-full accent-amber-500"
        />
        <div className="text-xs text-center text-gray-400 mt-1">Up to ${safeMaxRate.toLocaleString()}</div>
      </SidebarSection>

      <SidebarSection title="Availability" icon="fa-solid fa-calendar" defaultOpen={false}>
        <div className="space-y-0.5">
          {availabilityOptions.map((opt) => (
            <SidebarItem key={opt} className="group hover:bg-amber-50/60">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={availability.includes(opt)} onChange={() => toggleAvailability(opt)} className="w-4 h-4 accent-amber-500 rounded" />
                <span className="text-xs text-gray-700 group-hover:text-amber-800 transition-colors">{opt}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Distance" icon="fa-solid fa-location-dot" defaultOpen={false}>
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Within</span>
          <span className="font-bold text-amber-600">{distance} miles</span>
        </div>
        <input type="range" min="1" max="100" value={distance} onChange={(e) => setDistance(Number(e.target.value))} className="w-full accent-amber-500" />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>1 mi</span>
          <span>100 mi</span>
        </div>
      </SidebarSection>

      <SidebarSection title="Experience Level" icon="fa-solid fa-award" defaultOpen={false}>
        <div className="space-y-0.5">
          {experienceOptions.map((level) => (
            <SidebarItem key={level} active={experienceLevel === level}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="radio" name="sp-experience" checked={experienceLevel === level} onChange={() => setExperienceLevel(level)} className="w-4 h-4 accent-amber-500" />
                <span className="text-xs text-gray-700">{level}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <div className="pt-2">
        <button onClick={onClose} className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition-all duration-200 hover:brightness-105 hover:shadow-md cursor-pointer" type="button">
          Apply Filters
        </button>
        {hasActiveFilters && (
          <button onClick={clearAll} className="w-full mt-2 text-xs text-slate-400 hover:text-rose-600 transition-colors cursor-pointer" type="button">
            Clear All Filters
          </button>
        )}
      </div>
    </>
  );

  if (embedded) {
    return content;
  }

  return (
    <SidebarShell
      variant="panel"
      title="Provider Filters"
      icon="fa-solid fa-sliders"
      mobileOpen={isOpen}
      onClose={onClose}
      headerRight={
        hasActiveFilters ? (
          <button onClick={clearAll} className="text-slate-900 hover:underline transition-colors text-xs font-bold" type="button">
            Clear All
          </button>
        ) : undefined
      }
    >
      {content}
    </SidebarShell>
  );
}
