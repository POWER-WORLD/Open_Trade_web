"use client";

import { useMemo, useState } from "react";

import { SidebarItem } from "@/components/layout/sidebar/SidebarItem";
import { SidebarSection } from "@/components/layout/sidebar/SidebarSection";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";

type ProviderType = {
  key: string;
  label: string;
  icon: string;
};

type ServiceGroup = {
  group: string;
  categories: string[];
};

type FiltersBag = {
  spActiveType?: string;
  setSpActiveType?: (value: string) => void;
  spActiveCategory?: string;
  setSpActiveCategory?: (value: string) => void;
  spSearchQuery?: string;
  setSpSearchQuery?: (value: string) => void;
};

type ServiceProvidersSidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  filters?: FiltersBag;
  providerTypes?: ProviderType[];
  serviceGroups?: ServiceGroup[];
  embedded?: boolean;
};

const PROVIDER_TYPES: ProviderType[] = [
  { key: "all", label: "All Types", icon: "fa-th-large" },
  { key: "local_service", label: "Local Service", icon: "fa-location-dot" },
  { key: "in_shop_service", label: "In-Shop", icon: "fa-shop" },
  { key: "online_service", label: "Online Service", icon: "fa-globe" },
  { key: "professional_service", label: "Professional", icon: "fa-user-tie" },
  { key: "freelancer", label: "Freelancer", icon: "fa-laptop" },
  { key: "agency", label: "Agency", icon: "fa-building" },
  { key: "consulting_firm", label: "Consulting Firm", icon: "fa-briefcase" },
  { key: "enterprise_service", label: "Enterprise", icon: "fa-city" },
];

const SERVICE_GROUPS: ServiceGroup[] = [
  {
    group: "Local & On-Site",
    categories: ["home_services", "personal_services", "automotive", "repair_maintenance", "salon_spa", "restaurant", "repair_shop", "print_shop"],
  },
  {
    group: "Professional & Knowledge",
    categories: ["consulting", "coaching", "virtual_assistance", "digital_marketing", "it_support", "legal", "accounting", "healthcare", "architecture"],
  },
  {
    group: "Digital & Creative",
    categories: ["web_development", "app_development", "graphic_design", "content_writing", "video_editing", "seo_specialist", "marketing", "design", "development"],
  },
  {
    group: "Business & Enterprise",
    categories: ["recruitment", "event_management", "business_consulting", "financial_consulting", "startup_consulting", "it_infrastructure", "cloud_services", "logistics_services", "bpo_services"],
  },
];

export function ServiceProvidersSidebar({ isOpen, onClose, filters = {}, providerTypes = PROVIDER_TYPES, serviceGroups = SERVICE_GROUPS, embedded = false }: ServiceProvidersSidebarProps) {
  const {
    spActiveType = "all",
    setSpActiveType,
    spActiveCategory = "all",
    setSpActiveCategory,
    spSearchQuery = "",
    setSpSearchQuery,
  } = filters;

  const [minRating, setMinRating] = useState<number>(0);
  const [minRate, setMinRate] = useState("");
  const [maxRate, setMaxRate] = useState("300");
  const [distance, setDistance] = useState(25);
  const [availability, setAvailability] = useState<string[]>([]);
  const [experienceLevel, setExperienceLevel] = useState("");

  const availabilityOptions = useMemo(
    () => ["Available Today", "Weekend", "Weekdays", "Evenings", "Remote / Online", "On-Demand"],
    [],
  );

  const experienceOptions = useMemo(
    () => ["Entry (0-1 yrs)", "Intermediate (2-4 yrs)", "Expert (5-9 yrs)", "Master (10+ yrs)"],
    [],
  );

  const parsedMaxRate = Number.parseInt(maxRate || "300", 10);
  const safeMaxRate = Number.isNaN(parsedMaxRate) ? 300 : parsedMaxRate;

  const hasActiveFilters =
    spActiveType !== "all" ||
    spActiveCategory !== "all" ||
    spSearchQuery !== "" ||
    minRating > 0 ||
    Boolean(minRate) ||
    Boolean(maxRate) ||
    distance !== 25 ||
    availability.length > 0 ||
    Boolean(experienceLevel);

  const toggleAvailability = (option: string) => {
    setAvailability((current) => (current.includes(option) ? current.filter((item) => item !== option) : [...current, option]));
  };

  const clearAll = () => {
    setSpActiveType?.("all");
    setSpActiveCategory?.("all");
    setSpSearchQuery?.("");
    setMinRating(0);
    setMinRate("");
    setMaxRate("300");
    setDistance(25);
    setAvailability([]);
    setExperienceLevel("");
  };

  const content = (
    <>
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {spActiveType !== "all" && (
            <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {providerTypes.find((t) => t.key === spActiveType)?.label}
              <button onClick={() => setSpActiveType?.("all")} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {spActiveCategory !== "all" && (
            <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {spActiveCategory.replace(/_/g, " ")}
              <button onClick={() => setSpActiveCategory?.("all")} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {spSearchQuery && (
            <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs px-2.5 py-1 rounded-full font-medium">
              &quot;{spSearchQuery}&quot;
              <button onClick={() => setSpSearchQuery?.("")} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {minRating > 0 && (
            <span className="flex items-center gap-1 bg-yellow-50 text-yellow-700 border border-yellow-200 text-xs px-2.5 py-1 rounded-full font-medium">
              ★ {minRating}+
              <button onClick={() => setMinRating(0)} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {availability.map((option) => (
            <span key={option} className="flex items-center gap-1 bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {option}
              <button onClick={() => toggleAvailability(option)} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          ))}
          {experienceLevel && (
            <span className="flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {experienceLevel}
              <button onClick={() => setExperienceLevel("")} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
        </div>
      )}

      <SidebarSection title="Search" icon="fa-solid fa-magnifying-glass">
        <div className="relative">
          <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            value={spSearchQuery}
            onChange={(e) => setSpSearchQuery?.(e.target.value)}
            placeholder="Name, specialty, service..."
            className="w-full rounded-xl border border-gray-200 py-1.5 pl-8 pr-8 text-xs transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          {spSearchQuery && (
            <button onClick={() => setSpSearchQuery?.("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" type="button">
              <i className="fa-solid fa-times text-xs" />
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
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-all text-left font-medium ${spActiveType === type.key ? "bg-indigo-600 text-white shadow-sm" : "text-gray-700 hover:bg-indigo-50 hover:text-indigo-700"}`}
              type="button"
            >
              <i className={`fa-solid ${type.icon} w-4 text-center text-xs`} />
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
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-all border ${isActive ? "bg-indigo-600 text-white border-indigo-600" : "border-gray-200 text-gray-600 hover:border-indigo-400 hover:text-indigo-600 bg-white"}`}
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
            <SidebarItem key={stars} active={minRating === stars} className={minRating === stars ? "bg-yellow-50" : ""}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="radio" name="sp-rating" checked={minRating === stars} onChange={() => setMinRating(stars)} className="w-4 h-4 accent-indigo-600" />
                <span className="flex items-center gap-0.5 text-xs">
                  {Array.from({ length: 5 }, (_, i) => (
                    <i key={`${stars}-${i}`} className={`fa-${i < stars ? "solid" : "regular"} fa-star text-xs ${i < stars ? "text-yellow-400" : "text-gray-300"}`} />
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
            <input type="number" placeholder="Min" value={minRate} onChange={(e) => setMinRate(e.target.value)} className="w-full pl-6 pr-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
          <div className="relative w-1/2">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
            <input type="number" placeholder="Max" value={maxRate} onChange={(e) => setMaxRate(e.target.value)} className="w-full pl-6 pr-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
        </div>
        <input
          type="range"
          min="10"
          max="5000"
          value={safeMaxRate}
          onChange={(e) => setMaxRate(e.target.value)}
          className="w-full accent-indigo-600"
        />
        <div className="text-xs text-center text-gray-400 mt-1">Up to ${safeMaxRate.toLocaleString()}</div>
      </SidebarSection>

      <SidebarSection title="Availability" icon="fa-solid fa-calendar" defaultOpen={false}>
        <div className="space-y-0.5">
          {availabilityOptions.map((opt) => (
            <SidebarItem key={opt} className="group hover:bg-indigo-50">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={availability.includes(opt)} onChange={() => toggleAvailability(opt)} className="w-4 h-4 accent-indigo-600 rounded" />
                <span className="text-xs text-gray-700 group-hover:text-indigo-700 transition-colors">{opt}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Distance" icon="fa-solid fa-location-dot" defaultOpen={false}>
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Within</span>
          <span className="font-bold text-indigo-600">{distance} miles</span>
        </div>
        <input type="range" min="1" max="100" value={distance} onChange={(e) => setDistance(Number(e.target.value))} className="w-full accent-indigo-600" />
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
                <input type="radio" name="sp-experience" checked={experienceLevel === level} onChange={() => setExperienceLevel(level)} className="w-4 h-4 accent-indigo-600" />
                <span className="text-xs text-gray-700">{level}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <div className="pt-1.5">
        <button onClick={onClose} className="w-full rounded-xl bg-indigo-600 py-1.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-indigo-700 hover:shadow-md" type="button">
          Apply Filters
        </button>
        {hasActiveFilters && (
          <button onClick={clearAll} className="w-full mt-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors" type="button">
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
          <button onClick={clearAll} className="text-indigo-200 hover:text-white transition-colors text-xs font-semibold" type="button">
            Clear All
          </button>
        ) : undefined
      }
    >
      {content}
    </SidebarShell>
  );
}
