"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { SidebarItem } from "@/components/layout/sidebar/SidebarItem";
import { SidebarSection } from "@/components/layout/sidebar/SidebarSection";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { AppIcon } from "@/components/ui/AppIcon";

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
            <span key={c} className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {c}
              <button onClick={() => toggle(cats, setCats, c)} className="hover:text-red-500 transition-colors" type="button">
                <AppIcon name="times" className="text-[10px]" />
              </button>
            </span>
          ))}
          {opts.map((o) => (
            <span key={o} className="flex items-center gap-1 bg-orange-50 text-orange-800 border border-orange-200 text-xs px-2.5 py-1 rounded-full font-medium">
              {o}
              <button onClick={() => toggle(opts, setOpts, o)} className="hover:text-red-500 transition-colors" type="button">
                <AppIcon name="times" className="text-[10px]" />
              </button>
            </span>
          ))}
          {rating && (
            <span className="flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-300 text-xs px-2.5 py-1 rounded-full font-medium">
              {"★".repeat(rating)} & Up
              <button onClick={() => setRating(null)} className="hover:text-red-500 transition-colors" type="button">
                <AppIcon name="times" className="text-[10px]" />
              </button>
            </span>
          )}
        </div>
      )}

      <SidebarSection title="Categories" icon="fa-solid fa-tag">
        <div className="space-y-0.5">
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

      <SidebarSection title="Shop Rating" icon="fa-solid fa-star">
        <div className="space-y-0.5">
          {[5, 4, 3].map((stars) => (
            <SidebarItem key={stars} active={rating === stars} className={rating === stars ? "bg-amber-50" : ""}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="radio" name="shop-rating" checked={rating === stars} onChange={() => setRating(stars)} className="w-4 h-4 accent-amber-500" />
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

      <SidebarSection title="Distance" icon="fa-solid fa-location-dot">
        <div className="px-1">
          <div className="flex justify-between text-xs text-gray-500 mb-2">
            <span>Within</span>
            <span className="font-bold text-amber-600">{distance} miles</span>
          </div>
          <input type="range" min="1" max="100" value={distance} onChange={(e) => setDistance(Number(e.target.value))} className="w-full accent-amber-500" />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>1 mi</span>
            <span>100 mi</span>
          </div>
        </div>
      </SidebarSection>

      <SidebarSection title="Services Offered" icon="fa-solid fa-truck" defaultOpen={false}>
        <div className="space-y-0.5">
          {services.map((opt) => (
            <SidebarItem key={opt} className="group hover:bg-amber-50/60">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={opts.includes(opt)} onChange={() => toggle(opts, setOpts, opt)} className="w-4 h-4 accent-amber-500 rounded" />
                <span className="text-xs text-gray-700 group-hover:text-amber-800 transition-colors">{opt}</span>
              </label>
            </SidebarItem>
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
      title="Shop Filters"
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
