"use client";

import type { Dispatch, SetStateAction } from "react";

import { SidebarItem } from "@/components/layout/sidebar/SidebarItem";
import { SidebarSection } from "@/components/layout/sidebar/SidebarSection";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";

type ServicesCategoryGroup = {
  group: string;
  categories: string[];
};

type ServicesSidebarProps = {
  searchQuery: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  activeCategory: string;
  setActiveCategory: Dispatch<SetStateAction<string>>;
  sortBy: string;
  setSortBy: Dispatch<SetStateAction<string>>;
  minRating: number;
  setMinRating: Dispatch<SetStateAction<number>>;
  priceRange: [number, number];
  setPriceRange: Dispatch<SetStateAction<[number, number]>>;
  availableOnly: boolean;
  setAvailableOnly: Dispatch<SetStateAction<boolean>>;
  popularOnly: boolean;
  setPopularOnly: Dispatch<SetStateAction<boolean>>;
  isOpen?: boolean;
  onClose?: () => void;
  mobileOpen?: boolean;
  setMobileOpen?: Dispatch<SetStateAction<boolean>>;
  selectedLocations?: string[];
  setSelectedLocations?: Dispatch<SetStateAction<string[]>>;
  locationOptions?: string[];
  categoryGroups?: ServicesCategoryGroup[];
  embedded?: boolean;
};

const SERVICES_CATEGORY_GROUPS: ServicesCategoryGroup[] = [
  { group: "Home & Local", categories: ["home_services", "personal_services", "automotive", "salon_spa", "print_shop"] },
  { group: "Professional", categories: ["virtual_assistance", "legal", "healthcare", "seo_specialist"] },
  { group: "Digital & Creative", categories: ["web_development", "graphic_design", "video_editing", "content_writing", "digital_marketing"] },
  { group: "Business", categories: ["event_management", "business_consulting", "startup_consulting", "cloud_services"] },
];

const categoryLabel = (cat: string) => (cat ? cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : cat);

const DEFAULT_LOCATION_OPTIONS = ["Toronto", "Mississauga", "Brampton", "Scarborough", "Seattle", "Bellevue"];

export function ServicesSidebar({
  searchQuery,
  setSearchQuery,
  activeCategory,
  setActiveCategory,
  sortBy,
  setSortBy,
  minRating,
  setMinRating,
  priceRange,
  setPriceRange,
  availableOnly,
  setAvailableOnly,
  popularOnly,
  setPopularOnly,
  isOpen,
  onClose,
  mobileOpen,
  setMobileOpen,
  selectedLocations = [],
  setSelectedLocations,
  locationOptions = DEFAULT_LOCATION_OPTIONS,
  categoryGroups = SERVICES_CATEGORY_GROUPS,
  embedded = false,
}: ServicesSidebarProps) {
  const resolvedMobileOpen = isOpen ?? mobileOpen ?? false;
  const resolvedOnClose = onClose ?? (setMobileOpen ? () => setMobileOpen(false) : () => {});

  const hasFilters =
    Boolean(searchQuery) ||
    activeCategory !== "all" ||
    minRating > 0 ||
    priceRange[0] > 0 ||
    priceRange[1] < 5000 ||
    availableOnly ||
    popularOnly ||
    selectedLocations.length > 0 ||
    sortBy !== "relevance";

  const clearAll = () => {
    setSearchQuery("");
    setActiveCategory("all");
    setSortBy("relevance");
    setMinRating(0);
    setPriceRange([0, 5000]);
    setAvailableOnly(false);
    setPopularOnly(false);
    setSelectedLocations?.([]);
  };

  const toggleLocation = (location: string) => {
    if (!setSelectedLocations) {
      return;
    }

    setSelectedLocations((current) => (current.includes(location) ? current.filter((item) => item !== location) : [...current, location]));
  };

  const content = (
    <>
      {hasFilters && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {activeCategory !== "all" && (
            <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {categoryLabel(activeCategory)}
              <button onClick={() => setActiveCategory("all")} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {searchQuery && (
            <span className="flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs px-2.5 py-1 rounded-full font-medium">
              &quot;{searchQuery}&quot;
              <button onClick={() => setSearchQuery("")} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {minRating > 0 && (
            <span className="flex items-center gap-1 bg-yellow-50 text-yellow-700 border border-yellow-200 text-xs px-2.5 py-1 rounded-full font-medium">
              ★ {minRating}+
              <button onClick={() => setMinRating(0)} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {availableOnly && (
            <span className="flex items-center gap-1 bg-green-50 text-green-700 border border-green-200 text-xs px-2.5 py-1 rounded-full font-medium">
              Available Now
              <button onClick={() => setAvailableOnly(false)} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {popularOnly && (
            <span className="flex items-center gap-1 bg-orange-50 text-orange-700 border border-orange-200 text-xs px-2.5 py-1 rounded-full font-medium">
              Popular Only
              <button onClick={() => setPopularOnly(false)} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          )}
          {selectedLocations.map((location) => (
            <span key={location} className="flex items-center gap-1 bg-cyan-50 text-cyan-700 border border-cyan-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {location}
              <button onClick={() => toggleLocation(location)} className="hover:text-red-500 transition-colors" type="button"><i className="fa-solid fa-times text-[10px]" /></button>
            </span>
          ))}
        </div>
      )}

      <SidebarSection title="Search Services" icon="fa-solid fa-magnifying-glass">
        <div className="relative">
          <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g. cleaning, web dev…"
            className="w-full rounded-xl border border-gray-200 py-1.5 pl-8 pr-8 text-xs transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" type="button">
              <i className="fa-solid fa-xmark text-xs" />
            </button>
          )}
        </div>
      </SidebarSection>

      <SidebarSection title="Quick Filters" icon="fa-solid fa-bolt">
        <div className="space-y-0.5">
          <SidebarItem className="group hover:bg-green-50">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} className="w-4 h-4 accent-indigo-600 rounded" />
              <i className="fa-solid fa-circle text-green-500 text-xs" />
              <span className="text-xs text-gray-700 group-hover:text-green-700 transition-colors">Available Now</span>
            </label>
          </SidebarItem>
          <SidebarItem className="group hover:bg-orange-50">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={popularOnly} onChange={(e) => setPopularOnly(e.target.checked)} className="w-4 h-4 accent-indigo-600 rounded" />
              <i className="fa-solid fa-fire text-orange-500 text-xs" />
              <span className="text-xs text-gray-700 group-hover:text-orange-700 transition-colors">Popular Services</span>
            </label>
          </SidebarItem>
        </div>
      </SidebarSection>

      <SidebarSection title="Service Category" icon="fa-solid fa-th-large">
        <button
          onClick={() => setActiveCategory("all")}
          className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg mb-2 font-medium transition-all ${activeCategory === "all" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
          type="button"
        >
          <i className="fa-solid fa-th-large mr-2 text-xs" />
          All Categories
        </button>

        {categoryGroups.map((group) => (
          <div key={group.group} className="mb-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 pl-1">{group.group}</p>
            <div className="flex flex-wrap gap-1">
              {group.categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(activeCategory === cat ? "all" : cat)}
                  className={`text-[11px] px-2 py-0.5 rounded-full border font-medium transition-all ${activeCategory === cat ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-600 border-gray-200 hover:border-indigo-400 hover:text-indigo-600"}`}
                  type="button"
                >
                  {categoryLabel(cat)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </SidebarSection>

      <SidebarSection title="Minimum Rating" icon="fa-solid fa-star">
        <div className="flex gap-1.5 flex-wrap">
          {[0, 3, 4, 4.5, 5].map((r) => (
            <button
              key={r}
              onClick={() => setMinRating(r)}
              className={`flex-1 min-w-[40px] py-1.5 text-xs rounded-lg border font-semibold transition-all ${minRating === r ? "bg-yellow-400 border-yellow-400 text-white shadow-sm" : "bg-white border-gray-200 text-gray-600 hover:border-yellow-400 hover:text-yellow-600"}`}
              type="button"
            >
              {r === 0 ? "Any" : `${r}★`}
            </button>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Max Price" icon="fa-solid fa-dollar-sign">
        <div className="px-1">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Up to</span>
            <span className="font-bold text-indigo-600">
              {priceRange[1] >= 100000 ? "All prices ($100k+)" : `₹${priceRange[1].toLocaleString()}`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100000}
            step={500}
            value={priceRange[1]}
            onChange={(e) => setPriceRange([priceRange[0], Number.parseInt(e.target.value, 10)])}
            className="w-full accent-indigo-600"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>₹0</span>
            <span>₹1,00,000+</span>
          </div>
        </div>
      </SidebarSection>

      <SidebarSection title="Location" icon="fa-solid fa-location-dot" defaultOpen={false}>
        <div className="space-y-0.5 max-h-48 overflow-y-auto pr-1">
          {locationOptions.map((location) => (
            <SidebarItem key={location} className="group hover:bg-cyan-50">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedLocations.includes(location)}
                  onChange={() => toggleLocation(location)}
                  className="w-4 h-4 accent-indigo-600 rounded"
                />
                <span className="text-sm text-gray-700 group-hover:text-cyan-700 transition-colors">{location}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Sort By" icon="fa-solid fa-arrow-down-wide-short" defaultOpen={false}>
        <div className="space-y-0.5">
          {[
            { key: "relevance", label: "Relevance" },
            { key: "price_low_high", label: "Price: Low to High" },
            { key: "price_high_low", label: "Price: High to Low" },
            { key: "rating_high", label: "Rating" },
          ].map((option) => (
            <SidebarItem key={option.key} active={sortBy === option.key}>
              <button
                onClick={() => setSortBy(option.key)}
                className={`w-full text-left text-xs ${sortBy === option.key ? "text-indigo-700 font-semibold" : "text-gray-700"}`}
                type="button"
              >
                {option.label}
              </button>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <div className="pt-1.5">
        <button onClick={resolvedOnClose} className="w-full rounded-xl bg-indigo-600 py-1.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-indigo-700 hover:shadow-md" type="button">
          Apply Filters
        </button>
        {hasFilters && (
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
      title="Filter Services"
      icon="fa-solid fa-sliders"
      mobileOpen={resolvedMobileOpen}
      onClose={resolvedOnClose}
      headerRight={
        hasFilters ? (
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
