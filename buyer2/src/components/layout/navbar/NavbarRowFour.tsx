"use client";

import { useRef } from "react";
import {NavbarCategory, shopCategories, productCategories, serviceCategories, serviceProviderCategories } from "@/components/layout/navbar/navbarCategoryData";

type ViewType = "shops" | "products" | "serviceProviders" | "allServices";

type NavbarRowFourProps = {
  viewType: ViewType;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
};

export function NavbarRowFour({ viewType, activeCategory, onCategoryChange }: NavbarRowFourProps) {
  return (
    <>
      {viewType === "shops" && <NavbarCategoryNav categories={shopCategories} labelSuffix="Shops" activeColorClass="text-primary" activeCategory={activeCategory} onCategoryChange={onCategoryChange} />}
      {viewType === "products" && <NavbarCategoryNav categories={productCategories} labelSuffix="Products" activeColorClass="text-primary" activeCategory={activeCategory} onCategoryChange={onCategoryChange} />}
      {viewType === "serviceProviders" && <NavbarCategoryNav categories={serviceProviderCategories} labelSuffix="Providers" activeColorClass="text-indigo-600" activeCategory={activeCategory} onCategoryChange={onCategoryChange} />}
      {viewType === "allServices" && <NavbarCategoryNav categories={serviceCategories} labelSuffix="Services" activeColorClass="text-purple-600" activeCategory={activeCategory} onCategoryChange={onCategoryChange} />}
    </>
  );
}

type NavbarCategoryNavProps = {
  categories: NavbarCategory[];
  labelSuffix: string;
  activeColorClass?: string;
  activeCategory: string;
  onCategoryChange: (category: string) => void;
};

function NavbarCategoryNav({ categories, labelSuffix, activeColorClass = "text-primary", activeCategory, onCategoryChange }: NavbarCategoryNavProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) {
      return;
    }
    scrollRef.current.scrollBy({ left: direction === "left" ? -300 : 300, behavior: "smooth" });
  };

  let activeBgClass = "bg-primary border-primary";
  let hoverColorClass = "hover:text-primary hover:border-primary";

  if (activeColorClass === "text-purple-600" || activeColorClass === "text-purple-500") {
    activeBgClass = "bg-purple-600 border-purple-600";
    hoverColorClass = "hover:text-purple-600 hover:border-purple-400";
  } else if (activeColorClass.includes("indigo")) {
    activeBgClass = "bg-indigo-600 border-indigo-600";
    hoverColorClass = "hover:text-indigo-600 hover:border-indigo-400";
  }

  return (
    <nav id={`navbar-row-4-${labelSuffix.toLowerCase()}`} className="group sticky top-[var(--navbar-row4-top)] z-30 overflow-hidden border-b border-gray-200 bg-white py-1 shadow-sm sm:py-1.5">
      <div className="relative mx-auto max-w-[1920px] px-3 md:px-4 lg:px-5 xl:px-6">
        <button type="button" onClick={() => scroll("left")} className={`hidden lg:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white border border-gray-200 shadow-md rounded-full w-8 h-8 items-center justify-center text-gray-600 transition-colors opacity-0 group-hover:opacity-100 translate-x-2 ${hoverColorClass}`} aria-label={`Scroll ${labelSuffix} categories left`}>
          <i className="fa-solid fa-chevron-left text-sm" />
        </button>

        <div ref={scrollRef} className="hide-scrollbar flex items-center space-x-2 overflow-x-auto px-0.5 pb-0.5 scroll-smooth sm:space-x-2">
          {categories.map((cat) => {
            const bgGradient = cat.bgFrom ? `bg-gradient-to-br ${cat.bgFrom} ${cat.bgTo}` : "bg-gray-100";
            const iconColor = cat.iconBg ? cat.iconBg.replace("bg-", "text-") : "text-gray-600";
            const isActive = activeCategory === cat.name;

            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onCategoryChange(cat.name)}
                className={`flex items-center space-x-2 sm:space-x-2.5 pr-3.5 pl-1.5 sm:pr-4 sm:pl-2 py-1.5 sm:py-1.5 rounded-full transition-all whitespace-nowrap border ${isActive ? `${activeBgClass} text-white shadow-md` : "bg-white hover:bg-gray-50 text-gray-800 border-gray-200 hover:border-gray-300 hover:shadow-sm"}`}
              >
                <div className={`flex items-center justify-center w-8 h-8 rounded-full ${isActive ? "bg-white/20" : bgGradient}`}>
                  <i className={`fa-solid ${cat.icon} text-sm ${isActive ? "text-white" : iconColor}`} />
                </div>
                <div className="flex flex-col items-start leading-tight">
                  <span className="text-xs sm:text-sm font-medium">{cat.name}</span>
                  {cat.count && <span className={`text-[10px] font-normal ${isActive ? "text-white/80" : "text-gray-500"}`}>{cat.count} {labelSuffix}</span>}
                </div>
              </button>
            );
          })}
        </div>

        <button type="button" onClick={() => scroll("right")} className={`hidden lg:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white border border-gray-200 shadow-md rounded-full w-8 h-8 items-center justify-center text-gray-600 transition-colors opacity-0 group-hover:opacity-100 -translate-x-2 ${hoverColorClass}`} aria-label={`Scroll ${labelSuffix} categories right`}>
          <i className="fa-solid fa-chevron-right text-sm" />
        </button>
      </div>
    </nav>
  );
}
