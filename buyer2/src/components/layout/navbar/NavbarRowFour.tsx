"use client";

import { useRef } from "react";
import {
  NavbarCategory,
  seller_space_categories,
  productCategories,
  serviceCategories,
  serviceProviderCategories,
} from "@/components/layout/navbar/navbarCategoryData";

import type { ViewType } from "@/types/navigation";

type NavbarRowFourProps = {
  viewType: ViewType;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
};

export function NavbarRowFour({ viewType, activeCategory, onCategoryChange }: NavbarRowFourProps) {
  return (
    <>
      {viewType === "shops" && (
        <NavbarCategoryNav
          categories={seller_space_categories}
          labelSuffix="Shops"
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      )}
      {viewType === "products" && (
        <NavbarCategoryNav
          categories={productCategories}
          labelSuffix="Products"
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      )}
      {viewType === "serviceProviders" && (
        <NavbarCategoryNav
          categories={serviceProviderCategories}
          labelSuffix="Providers"
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      )}
      {viewType === "allServices" && (
        <NavbarCategoryNav
          categories={serviceCategories}
          labelSuffix="Services"
          activeCategory={activeCategory}
          onCategoryChange={onCategoryChange}
        />
      )}
    </>
  );
}

type NavbarCategoryNavProps = {
  categories: NavbarCategory[];
  labelSuffix: string;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
};

function NavbarCategoryNav({
  categories,
  labelSuffix,
  activeCategory,
  onCategoryChange,
}: NavbarCategoryNavProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) {
      return;
    }
    scrollRef.current.scrollBy({ left: direction === "left" ? -300 : 300, behavior: "smooth" });
  };

  return (
    <nav
      id={`navbar-row-4-${labelSuffix.toLowerCase()}`}
      className="group sticky top-[var(--navbar-row4-top)] z-30 overflow-hidden border-b border-gray-200/80 bg-white py-1.5 shadow-2xs"
    >
      <div className="relative mx-auto max-w-[1920px] px-3 md:px-4 lg:px-5 xl:px-6">
        <button
          type="button"
          onClick={() => scroll("left")}
          className="hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white border border-slate-200 shadow-md rounded-full w-8 h-8 items-center justify-center text-slate-600 transition-colors opacity-0 group-hover:opacity-100 translate-x-2 hover:border-amber-400 hover:text-amber-600"
          aria-label={`Scroll ${labelSuffix} categories left`}
        >
          <i className="fa-solid fa-chevron-left text-xs" />
        </button>

        <div
          ref={scrollRef}
          className="hide-scrollbar flex items-center space-x-2 overflow-x-auto px-0.5 pb-0.5 scroll-smooth"
        >
          {categories.map((cat) => {
            const bgGradient = cat.bgFrom ? `bg-gradient-to-br ${cat.bgFrom} ${cat.bgTo}` : "bg-amber-50";
            const iconColor = cat.iconBg ? cat.iconBg.replace("bg-", "text-") : "text-amber-600";
            const isActive = activeCategory === cat.name;

            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onCategoryChange(cat.name)}
                className={`flex items-center space-x-2 sm:space-x-2.5 pr-3.5 pl-1.5 sm:pr-4 sm:pl-2 py-1 sm:py-1.5 rounded-full transition-all whitespace-nowrap border ${
                  isActive
                    ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs border-transparent"
                    : "bg-white hover:bg-amber-50/50 text-slate-800 border-slate-200/80 hover:border-amber-300 hover:shadow-2xs"
                }`}
              >
                <div
                  className={`flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full ${
                    isActive ? "bg-white/30 text-slate-950" : bgGradient
                  }`}
                >
                  <i className={`fa-solid ${cat.icon} text-xs sm:text-sm ${isActive ? "text-slate-950" : iconColor}`} />
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-xs sm:text-sm font-semibold">{cat.name}</span>
                  {cat.count && (
                    <span
                      className={`text-[10px] font-normal ${isActive ? "text-slate-900/80" : "text-slate-400"}`}
                    >
                      {cat.count} {labelSuffix}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scroll("right")}
          className="hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white border border-slate-200 shadow-md rounded-full w-8 h-8 items-center justify-center text-slate-600 transition-colors opacity-0 group-hover:opacity-100 -translate-x-2 hover:border-amber-400 hover:text-amber-600"
          aria-label={`Scroll ${labelSuffix} categories right`}
        >
          <i className="fa-solid fa-chevron-right text-xs" />
        </button>
      </div>
    </nav>
  );
}
