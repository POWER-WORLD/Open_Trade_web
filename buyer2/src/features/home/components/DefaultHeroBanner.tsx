"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";

export type DefaultHeroBannerProps = {
  compact?: boolean;
  title?: string;
  subtitle?: string;
  image?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  overlayClassName?: string;
};

const SEARCH_TABS = [
  { id: "all", label: "All Marketplace", icon: "fa-solid fa-globe" },
  { id: "products", label: "Products", icon: "fa-solid fa-box" },
  { id: "services", label: "Services", icon: "fa-solid fa-screwdriver-wrench" },
  { id: "shops", label: "Stores", icon: "fa-solid fa-store" },
  { id: "providers", label: "Freelancers", icon: "fa-solid fa-user-tie" },
] as const;

type SearchTabId = (typeof SEARCH_TABS)[number]["id"];

const TRENDING_TAGS = [
  { label: "Electronics", href: "/products" },
  { label: "Web Development", href: "/services" },
  { label: "Graphic Design", href: "/providers" },
  { label: "Fashion & Apparel", href: "/products" },
  { label: "Local Home Services", href: "/services" },
];

export function DefaultHeroBanner({
  compact = false,
  title = "One Marketplace. Endless Opportunities.",
  subtitle = "Buy • Sell • Hire • Grow — Discover verified shops, premium products, top services, and professional providers in one place.",
  image = "/images/openedtrade-hero-banner.jpg",
  primaryCtaLabel = "Explore Marketplace",
  primaryCtaHref = "/shops",
  secondaryCtaLabel = "Today's Deals",
  secondaryCtaHref = "/deals",
  overlayClassName = "",
}: DefaultHeroBannerProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SearchTabId>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    const encoded = encodeURIComponent(query);

    switch (activeTab) {
      case "products":
        router.push(query ? `/products?q=${encoded}` : "/products");
        break;
      case "services":
        router.push(query ? `/services?q=${encoded}` : "/services");
        break;
      case "shops":
        router.push(query ? `/shops?q=${encoded}` : "/shops");
        break;
      case "providers":
        router.push(query ? `/providers?q=${encoded}` : "/providers");
        break;
      case "all":
      default:
        router.push(query ? `/products?q=${encoded}` : "/products");
        break;
    }
  };

  // Compact Variant (used on subpages like /deals, /new, /featured)
  if (compact) {
    return (
      <div className="relative overflow-hidden border-b border-amber-200/80 bg-gradient-to-b from-amber-50/70 via-white to-amber-50/30 px-4 py-8 text-slate-900 sm:px-6 lg:py-10">
        <div className="pointer-events-none absolute -left-10 top-0 h-48 w-48 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-10 bottom-0 h-48 w-48 rounded-full bg-orange-400/15 blur-3xl" />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <div className="mb-3 inline-flex items-center gap-2">
            <OpenedTradeLogo size="xs" />
            <span className="rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-slate-950 shadow-xs">
              Buy • Sell • Hire • Grow
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl lg:text-4xl">
            {title}
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-xs font-medium text-slate-600 sm:text-sm">
            {subtitle}
          </p>
        </div>
      </div>
    );
  }

  // Full High-Impact Hero Banner for Home / Main Showcase
  return (
    <section
      id="hero-banner"
      className={`relative overflow-hidden bg-gradient-to-b from-amber-50/70 via-white to-slate-50/50 border-b border-amber-200/60 ${overlayClassName}`}
    >
      {/* Background Decorative Tech Dot Grid & Ambient Radiance */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage: "radial-gradient(#0f172a 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />
      <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-20 h-96 w-96 rounded-full bg-orange-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-10 left-10 h-72 w-72 rounded-full bg-yellow-300/20 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-[1920px] px-4 pt-6 pb-12 sm:px-6 sm:pt-8 sm:pb-16 lg:px-8 xl:px-12">

        {/* 2-Column Hero Showcase */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8 xl:gap-14">
          {/* Left Column: Core Value Proposition & Search Engine */}
          <div className="lg:col-span-7 xl:col-span-7">

            {/* Main Headline */}
            <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-5xl lg:text-5xl xl:text-6xl leading-[1.12]">
              One Marketplace.{" "}
              <span className="bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 bg-clip-text text-transparent">
                Endless Opportunities.
              </span>
            </h1>

            {/* Value Proposition Description */}
            <p className="mt-4 max-w-2xl text-sm sm:text-base lg:text-lg text-slate-600 font-medium leading-relaxed">
              Connecting buyers with verified digital stores, global products, freelance specialists,
              and professional local service providers worldwide.
            </p>

            

            {/* Trust Metrics Strip */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-center shadow-2xs backdrop-blur-xs">
                <div className="text-lg sm:text-xl font-black text-slate-950">10,000+</div>
                <div className="text-[11px] font-semibold text-slate-500">Verified Stores</div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-center shadow-2xs backdrop-blur-xs">
                <div className="text-lg sm:text-xl font-black text-slate-950">500,000+</div>
                <div className="text-[11px] font-semibold text-slate-500">Live Products</div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-center shadow-2xs backdrop-blur-xs">
                <div className="text-lg sm:text-xl font-black text-slate-950">25,000+</div>
                <div className="text-[11px] font-semibold text-slate-500">Top Services</div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-center shadow-2xs backdrop-blur-xs">
                <div className="text-lg sm:text-xl font-black text-amber-600 flex items-center justify-center gap-1">
                  <i className="fa-solid fa-star text-xs text-amber-500" />
                  <span>4.9 / 5</span>
                </div>
                <div className="text-[11px] font-semibold text-slate-500">Buyer Rating</div>
              </div>
            </div>
          </div>

        </div>


        {/* Bottom Future of Commerce Ribbon */}
        <div className="mt-8 flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 via-white to-amber-50 px-5 py-2 text-xs font-bold text-slate-800 shadow-sm">
            <span className="text-base">🚀</span>
            <span className="font-extrabold text-amber-800">Building the Future of Commerce:</span>
            <span className="text-slate-600">One secure ecosystem for buyers, sellers, and service providers.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
