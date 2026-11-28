"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { SidebarItem } from "@/components/layout/sidebar/SidebarItem";
import { SidebarSection } from "@/components/layout/sidebar/SidebarSection";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { AppIcon } from "@/components/ui/AppIcon";

type ProductSidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  categories?: string[];
  brands?: string[];
  deliveryOptions?: string[];
  conditions?: string[];
  embedded?: boolean;
};

const CATEGORIES = ["Mobiles", "Laptops", "T-shirts", "Sofas", "Luxury Watches", "Designer Bags"];
const BRANDS = ["Apple", "Samsung", "Sony", "LG", "Nike", "Adidas"];
const DELIVERY = ["Free Shipping", "Express Delivery"];
const CONDITIONS = ["New", "Refurbished", "Used"];

export function ProductSidebar({
  isOpen,
  onClose,
  categories = CATEGORIES,
  brands: brandOptions = BRANDS,
  deliveryOptions = DELIVERY,
  conditions = CONDITIONS,
  embedded = false,
}: ProductSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [cats, setCats] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    const cat = new URLSearchParams(window.location.search).get("category");
    return cat ? [cat] : [];
  });
  const [brands, setBrands] = useState<string[]>([]);
  const [delivery, setDelivery] = useState<string[]>([]);
  const [condition, setCondition] = useState<string[]>([]);
  const [rating, setRating] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    const r = Number(new URLSearchParams(window.location.search).get("rating"));
    return Number.isFinite(r) && r > 0 ? r : null;
  });
  const [minPrice, setMinPrice] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("minPrice") ?? "";
  });
  const [maxPrice, setMaxPrice] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("maxPrice") ?? "";
  });
  const [sliderMax, setSliderMax] = useState(10000);

  const hasFilters = useMemo(
    () => cats.length > 0 || brands.length > 0 || delivery.length > 0 || condition.length > 0 || rating !== null || Boolean(minPrice) || Boolean(maxPrice),
    [cats, brands, delivery, condition, rating, minPrice, maxPrice],
  );

  const toggle = (list: string[], setter: (next: string[]) => void, value: string) => {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  const applyFilters = () => {
    if (typeof window === "undefined") {
      onClose();
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (cats.length > 0) {
      params.set("category", cats[0]);
    } else {
      params.delete("category");
    }

    if (rating) {
      params.set("rating", String(rating));
    } else {
      params.delete("rating");
    }

    if (minPrice) {
      params.set("minPrice", minPrice);
    } else {
      params.delete("minPrice");
    }

    if (maxPrice) {
      params.set("maxPrice", maxPrice);
    } else {
      params.delete("maxPrice");
    }

    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    onClose();
  };

  const clearAll = () => {
    setCats([]);
    setBrands([]);
    setDelivery([]);
    setCondition([]);
    setRating(null);
    setMinPrice("");
    setMaxPrice("");
    setSliderMax(10000);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.delete("category");
      params.delete("rating");
      params.delete("minPrice");
      params.delete("maxPrice");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  };

  const content = (
    <>
      {hasFilters && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {cats.map((c) => (
            <span key={c} className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {c}
              <button onClick={() => toggle(cats, setCats, c)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          ))}
          {brands.map((b) => (
            <span key={b} className="flex items-center gap-1 bg-orange-50 text-orange-800 border border-orange-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {b}
              <button onClick={() => toggle(brands, setBrands, b)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          ))}
          {rating && (
            <span className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-300 text-xs px-2.5 py-1 rounded-full font-medium">
              {"★".repeat(rating)} & Up
              <button onClick={() => setRating(null)} className="hover:text-red-500 transition-colors" type="button"><AppIcon name="times" className="text-[10px]" /></button>
            </span>
          )}
        </div>
      )}

      <SidebarSection title="Categories" icon="fa-solid fa-tag">
        <div className="space-y-0.5 max-h-52 overflow-y-auto pr-1">
          {categories.map((cat) => (
            <SidebarItem key={cat} className="group hover:bg-amber-50/60">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={cats.includes(cat)} onChange={() => toggle(cats, setCats, cat)} className="w-4 h-4 accent-amber-500 rounded" />
                <span className="text-xs text-gray-700 transition-colors group-hover:text-amber-800">{cat}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Price Range" icon="fa-solid fa-dollar-sign">
        <div className="px-1">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Up to</span>
            <span className="font-bold text-amber-600">${sliderMax.toLocaleString()}</span>
          </div>
          <input
            type="range"
            min="0"
            max="10000"
            step="100"
            value={sliderMax}
            onChange={(e) => {
              setSliderMax(Number(e.target.value));
              setMaxPrice(e.target.value);
            }}
            className="w-full accent-amber-500"
          />
          <div className="flex gap-2 mt-3">
            <div className="relative w-1/2">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
              <input type="number" placeholder="Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="w-full pl-6 pr-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-amber-400" />
            </div>
            <div className="relative w-1/2">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">$</span>
              <input type="number" placeholder="Max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="w-full pl-6 pr-2 py-1 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-amber-400" />
            </div>
          </div>
        </div>
      </SidebarSection>

      <SidebarSection title="Product Rating" icon="fa-solid fa-star">
        <div className="space-y-0.5">
          {[5, 4, 3].map((stars) => (
            <SidebarItem key={stars} active={rating === stars} className={rating === stars ? "bg-amber-50" : ""}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="radio" name="product-rating" checked={rating === stars} onChange={() => setRating(stars)} className="w-4 h-4 accent-amber-500" />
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

      <SidebarSection title="Brand" icon="fa-solid fa-building" defaultOpen={false}>
        <div className="space-y-0.5">
          {brandOptions.map((brand) => (
            <SidebarItem key={brand} className="group hover:bg-amber-50/60">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={brands.includes(brand)} onChange={() => toggle(brands, setBrands, brand)} className="w-4 h-4 accent-amber-500 rounded" />
                <span className="text-xs text-gray-700 group-hover:text-amber-800 transition-colors">{brand}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Delivery" icon="fa-solid fa-truck" defaultOpen={false}>
        <div className="space-y-0.5">
          {deliveryOptions.map((opt) => (
            <SidebarItem key={opt} className="group hover:bg-amber-50/60">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={delivery.includes(opt)} onChange={() => toggle(delivery, setDelivery, opt)} className="w-4 h-4 accent-amber-500 rounded" />
                <span className="text-xs text-gray-700 group-hover:text-amber-800 transition-colors">{opt}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Condition" icon="fa-solid fa-box" defaultOpen={false}>
        <div className="flex flex-wrap gap-2">
          {conditions.map((opt) => (
            <button
              key={opt}
              onClick={() => toggle(condition, setCondition, opt)}
              className={`px-3 py-1 rounded-full text-xs border font-medium transition-all ${condition.includes(opt) ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 border-transparent shadow-xs font-bold" : "bg-white text-gray-600 border-gray-200 hover:border-amber-400 hover:text-amber-800"}`}
              type="button"
            >
              {opt}
            </button>
          ))}
        </div>
      </SidebarSection>

      <div className="pt-2">
        <button onClick={applyFilters} className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-2.5 text-xs font-bold text-slate-950 shadow-sm transition-all duration-200 hover:brightness-105 hover:shadow-md cursor-pointer" type="button">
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
      title="Product Filters"
      icon="fa-solid fa-sliders"
      mobileOpen={isOpen}
      onClose={onClose}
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
