"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { SidebarItem } from "@/components/layout/sidebar/SidebarItem";
import { SidebarSection } from "@/components/layout/sidebar/SidebarSection";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";

type ShopSidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  categories?: string[];
  services?: string[];
  embedded?: boolean;
};

const CATEGORIES = ["Clothing Stores", "Electronic Shops", "Supermarkets", "Pharmacies", "Bookshops", "Furniture Stores"];
const SERVICES = ["Click & Collect", "Local Delivery", "Same Day Dispatch", "Gift Wrapping"];

export function ShopSidebar({ isOpen, onClose, categories = CATEGORIES, services = SERVICES, embedded = false }: ShopSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [cats, setCats] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    const cat = new URLSearchParams(window.location.search).get("category");
    return cat ? [cat] : [];
  });
  const [opts, setOpts] = useState<string[]>([]);
  const [rating, setRating] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    const r = Number(new URLSearchParams(window.location.search).get("rating"));
    return Number.isFinite(r) && r > 0 ? r : null;
  });
  const [distance, setDistance] = useState(25);

  const hasFilters = useMemo(() => cats.length > 0 || opts.length > 0 || rating !== null || distance !== 25, [cats, opts, rating, distance]);

  const toggle = (list: string[], setter: (next: string[]) => void, val: string) => {
    setter(list.includes(val) ? list.filter((item) => item !== val) : [...list, val]);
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

    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    onClose();
  };

  const clearAll = () => {
    setCats([]);
    setOpts([]);
    setRating(null);
    setDistance(25);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.delete("category");
      params.delete("rating");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }
  };

  const content = (
    <>
      {hasFilters && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {cats.map((c) => (
            <span key={c} className="flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {c}
              <button onClick={() => toggle(cats, setCats, c)} className="hover:text-red-500 transition-colors" type="button">
                <i className="fa-solid fa-times text-[10px]" />
              </button>
            </span>
          ))}
          {opts.map((o) => (
            <span key={o} className="flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {o}
              <button onClick={() => toggle(opts, setOpts, o)} className="hover:text-red-500 transition-colors" type="button">
                <i className="fa-solid fa-times text-[10px]" />
              </button>
            </span>
          ))}
          {rating && (
            <span className="flex items-center gap-1 bg-yellow-50 text-yellow-700 border border-yellow-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {"★".repeat(rating)} & Up
              <button onClick={() => setRating(null)} className="hover:text-red-500 transition-colors" type="button">
                <i className="fa-solid fa-times text-[10px]" />
              </button>
            </span>
          )}
        </div>
      )}

      <SidebarSection title="Categories" icon="fa-solid fa-tag">
        <div className="space-y-0.5">
          {categories.map((cat) => (
            <SidebarItem key={cat} className="group hover:bg-indigo-50">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={cats.includes(cat)} onChange={() => toggle(cats, setCats, cat)} className="w-4 h-4 accent-indigo-600 rounded" />
                <span className="text-xs text-gray-700 transition-colors group-hover:text-indigo-700">{cat}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <SidebarSection title="Shop Rating" icon="fa-solid fa-star">
        <div className="space-y-0.5">
          {[5, 4, 3].map((stars) => (
            <SidebarItem key={stars} active={rating === stars} className={rating === stars ? "bg-yellow-50" : ""}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="radio" name="shop-rating" checked={rating === stars} onChange={() => setRating(stars)} className="w-4 h-4 accent-indigo-600" />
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

      <SidebarSection title="Distance" icon="fa-solid fa-location-dot">
        <div className="px-1">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Within</span>
            <span className="font-bold text-indigo-600">{distance} miles</span>
          </div>
          <input type="range" min="1" max="100" value={distance} onChange={(e) => setDistance(Number(e.target.value))} className="w-full accent-indigo-600" />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>1 mi</span>
            <span>100 mi</span>
          </div>
        </div>
      </SidebarSection>

      <SidebarSection title="Services Offered" icon="fa-solid fa-truck" defaultOpen={false}>
        <div className="space-y-0.5">
          {services.map((opt) => (
            <SidebarItem key={opt} className="group hover:bg-indigo-50">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={opts.includes(opt)} onChange={() => toggle(opts, setOpts, opt)} className="w-4 h-4 accent-indigo-600 rounded" />
                <span className="text-xs text-gray-700 group-hover:text-indigo-700 transition-colors">{opt}</span>
              </label>
            </SidebarItem>
          ))}
        </div>
      </SidebarSection>

      <div className="pt-1.5">
        <button onClick={applyFilters} className="w-full rounded-xl bg-indigo-600 py-1.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-indigo-700 hover:shadow-md" type="button">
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
      title="Shop Filters"
      icon="fa-solid fa-sliders"
      mobileOpen={isOpen}
      onClose={onClose}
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
