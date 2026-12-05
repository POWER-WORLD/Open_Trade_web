"use client";

import type { Dispatch, SetStateAction } from "react";

import { SidebarItem } from "@/components/layout/sidebar/SidebarItem";
import { SidebarSection } from "@/components/layout/sidebar/SidebarSection";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { AppIcon } from "@/components/ui/AppIcon";
import { formatTaxonomyLabel } from "@/utils/taxonomy";

type ServicesCategoriesGroup = {
  group: string;
  categories: string[];
};

type ServicesSidebarProps = {
  searchQuery: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  activeCategories: string[];
  setActiveCategories: Dispatch<SetStateAction<string[]>>;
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
  categoriesGroups?: ServicesCategoriesGroup[];
  embedded?: boolean;
};

const SERVICES_CATEGORIES_GROUPS: ServicesCategoriesGroup[] = [
  { group: "Home & Local", categories: ["home_services", "personal_services", "automotive", "salon_spa", "print_shop"] },
  { group: "Professional", categories: ["virtual_assistance", "legal", "healthcare", "seo_specialist"] },
  { group: "Digital & Creative", categories: ["web_development", "graphic_design", "video_editing", "content_writing", "digital_marketing"] },
  { group: "Business", categories: ["event_management", "business_consulting", "startup_consulting", "cloud_services"] },
];

const DEFAULT_LOCATION_OPTIONS = ["Toronto", "Mississauga", "Brampton", "Scarborough", "Seattle", "Bellevue"];

export function ServicesSidebar({
  searchQuery,
  setSearchQuery,
  activeCategories,
  setActiveCategories,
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
  categoriesGroups = SERVICES_CATEGORIES_GROUPS,
  embedded = false,
}: ServicesSidebarProps) {
  const resolvedMobileOpen = isOpen ?? mobileOpen ?? false;
  const resolvedOnClose = onClose ?? (setMobileOpen ? () => setMobileOpen(false) : () => {});

  const hasFilters =
    Boolean(searchQuery) ||
    activeCategories.length > 0 ||
    minRating > 0 ||
    priceRange[0] > 0 ||
    priceRange[1] < 100000 ||
    availableOnly ||
    popularOnly ||
    selectedLocations.length > 0 ||
    sortBy !== "relevance";

  const clearAll = () => {
    setSearchQuery("");
    setActiveCategories([]);
    setSortBy("relevance");
    setMinRating(0);
    setPriceRange([0, 100000]);
    setAvailableOnly(false);
    setPopularOnly(false);
    setSelectedLocations?.([]);
  };

  const toggleCategoriesItem = (value: string) => {
    setActiveCategories((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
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
          {activeCategories.map((selectedItem) => (
            <span key={selectedItem} className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {formatTaxonomyLabel(selectedItem)}
              <button onClick={() => toggleCategoriesItem(selectedItem)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          ))}
          {searchQuery && (
            <span className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              &quot;{searchQuery}&quot;
              <button onClick={() => setSearchQuery("")} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
          {minRating > 0 && (
            <span className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-300 text-xs px-2.5 py-1 rounded-full font-medium">
              ★ {minRating}+
              <button onClick={() => setMinRating(0)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
          {availableOnly && (
            <span className="flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs px-2.5 py-1 rounded-full font-medium">
              Available Now
              <button onClick={() => setAvailableOnly(false)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
          {popularOnly && (
            <span className="flex items-center gap-1 bg-orange-50 text-orange-800 border border-orange-200 text-xs px-2.5 py-1 rounded-full font-medium">
              Popular Only
              <button onClick={() => setPopularOnly(false)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
          {selectedLocations.map((location) => (
            <span key={location} className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {location}
              <button onClick={() => toggleLocation(location)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          ))}
        </div>
      )}

      <SidebarSection title="Search Services" icon="fa-solid fa-magnifying-glass">
        <div className="relative">
          <AppIcon name="magnifying-glass" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
          <input
            type="text"
            aria-label="Search services"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g. cleaning, web dev…"
            className="w-full rounded-xl border border-gray-200 py-1.5 pl-8 pr-8 text-xs transition-all focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} aria-label="Clear service search" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" type="button">
              <AppIcon name="xmark" className="text-xs" aria-hidden="true" />
            </button>
          )}
        </div>
      </SidebarSection>

      <SidebarSection title="Quick Filters" icon="fa-solid fa-bolt">
        <div className="space-y-0.5">
          <SidebarItem className="group hover:bg-emerald-50">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={availableOnly} onChange={(e) => setAvailableOnly(e.target.checked)} className="w-4 h-4 accent-amber-500 rounded" />
              <AppIcon name="circle" className="text-emerald-500 text-xs" />
              <span className="text-xs text-gray-700 group-hover:text-emerald-700 transition-colors">Available Now</span>
            </label>
          </SidebarItem>
          <SidebarItem className="group hover:bg-orange-50">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={popularOnly} onChange={(e) => setPopularOnly(e.target.checked)} className="w-4 h-4 accent-amber-500 rounded" />
              <AppIcon name="fire" className="text-orange-500 text-xs" />
              <span className="text-xs text-gray-700 group-hover:text-orange-700 transition-colors">Popular Services</span>
            </label>
          </SidebarItem>
        </div>
      </SidebarSection>

      <SidebarSection title="Service Categories" icon="fa-solid fa-th-large">
        <button
          onClick={() => setActiveCategories([])}
          className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg mb-2 font-medium transition-all ${activeCategories.length === 0 ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs" : "bg-gray-100 text-gray-700 hover:bg-amber-50/70"}`}
          type="button"
        >
          <AppIcon name="th-large" className="mr-2 text-xs" />
          All Categories
        </button>

        {categoriesGroups.map((group) => (
          <div key={group.group} className="mb-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5 pl-1">{group.group}</p>
            <div className="flex flex-wrap gap-1">
              {group.categories.map((cat) => {
                const isSelected = activeCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    onClick={() => toggleCategoriesItem(cat)}
                    className={`text-[11px] px-2 py-0.5 rounded-full border font-medium transition-all ${isSelected ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold border-transparent shadow-xs" : "bg-white text-gray-600 border-gray-200 hover:border-amber-400 hover:text-amber-800"}`}
                    type="button"
                  >
                    {formatTaxonomyLabel(cat)}
                  </button>
                );
              })}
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
              className={`flex-1 min-w-[40px] py-1.5 text-xs rounded-lg border font-semibold transition-all ${minRating === r ? "bg-gradient-to-r from-amber-400 to-amber-500 border-transparent text-slate-950 font-bold shadow-xs" : "bg-white border-gray-200 text-gray-600 hover:border-amber-400 hover:text-amber-700"}`}
              type="button"
            >
              {r === 0 ? "Any" : `${r}★`}
            </button>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Max Price" icon="fa-solid fa-indian-rupee-sign">
        <div className="px-1">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Up to</span>
            <span className="font-bold text-amber-600">
              {priceRange[1] >= 100000 ? "All prices (₹1,00,000+)" : `₹${priceRange[1].toLocaleString("en-IN")}`}
            </span>
          </div>
          <input
            type="range"
            aria-label="Maximum service price"
            min={0}
            max={100000}
            step={500}
            value={priceRange[1]}
            onChange={(e) => setPriceRange([priceRange[0], Number.parseInt(e.target.value, 10)])}
            className="w-full accent-amber-500"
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
            <SidebarItem key={location} className="group hover:bg-amber-50/60">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedLocations.includes(location)}
                  onChange={() => toggleLocation(location)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <span className="text-sm text-gray-700 group-hover:text-amber-800 transition-colors">{location}</span>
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
                className={`w-full text-left text-xs ${sortBy === option.key ? "text-amber-800 font-bold" : "text-gray-700"}`}
                type="button"
              >
                {option.label}
              </button>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <div className="pt-2">
        <button onClick={resolvedOnClose} className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition-all duration-200 hover:brightness-105 hover:shadow-md cursor-pointer" type="button">
          Apply Filters
        </button>
        {hasFilters && (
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
      title="Filter Services"
      icon="fa-solid fa-sliders"
      mobileOpen={resolvedMobileOpen}
      onClose={resolvedOnClose}
      headerRight={
        hasFilters ? (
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
