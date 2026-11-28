import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import {
  formatHeroMetricCount,
  formatHeroRating,
} from "@/features/home/utils/heroMetrics";
import { AppIcon } from "@/components/ui/AppIcon";

export type DefaultHeroBannerProps = {
  compact?: boolean;
  title?: string;
  subtitle?: string;
  overlayClassName?: string;
  storesCount?: number;
  productsCount?: number;
  servicesCount?: number;
  averageRating?: number;
};

export function DefaultHeroBanner({
  compact = false,
  title = "One Marketplace. Endless Opportunities.",
  subtitle = "Buy • Sell • Hire • Grow — Discover verified shops, premium products, top services, and professional providers in one place.",
  overlayClassName = "",
  storesCount,
  productsCount,
  servicesCount,
  averageRating,
}: DefaultHeroBannerProps) {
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

  const formattedStoresCount = formatHeroMetricCount(storesCount);
  const formattedProductsCount = formatHeroMetricCount(productsCount);
  const formattedServicesCount = formatHeroMetricCount(servicesCount);
  const formattedRatingDisplay = formatHeroRating(averageRating);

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
          {/* Left Column: Core Value Proposition */}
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
              <div
                className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-center shadow-2xs backdrop-blur-xs"
                aria-label={`${formattedStoresCount} Verified Stores`}
                data-testid="hero-metric-stores"
              >
                <span className="sr-only">{formattedStoresCount} Verified Stores</span>
                <div className="text-lg sm:text-xl font-black text-slate-950">
                  {formattedStoresCount}
                </div>
                <div className="text-[11px] font-semibold text-slate-500">
                  Verified Stores
                </div>
              </div>

              <div
                className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-center shadow-2xs backdrop-blur-xs"
                aria-label={`${formattedProductsCount} Live Products`}
                data-testid="hero-metric-products"
              >
                <span className="sr-only">{formattedProductsCount} Live Products</span>
                <div className="text-lg sm:text-xl font-black text-slate-950">
                  {formattedProductsCount}
                </div>
                <div className="text-[11px] font-semibold text-slate-500">
                  Live Products
                </div>
              </div>

              <div
                className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-center shadow-2xs backdrop-blur-xs"
                aria-label={`${formattedServicesCount} Top Services`}
                data-testid="hero-metric-services"
              >
                <span className="sr-only">{formattedServicesCount} Top Services</span>
                <div className="text-lg sm:text-xl font-black text-slate-950">
                  {formattedServicesCount}
                </div>
                <div className="text-[11px] font-semibold text-slate-500">
                  Top Services
                </div>
              </div>

              <div
                className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 text-center shadow-2xs backdrop-blur-xs"
                aria-label={`${formattedRatingDisplay} Buyer Rating`}
                data-testid="hero-metric-rating"
              >
                <span className="sr-only">{formattedRatingDisplay} Buyer Rating</span>
                <div className="text-lg sm:text-xl font-black text-amber-600 flex items-center justify-center gap-1">
                  <AppIcon name="star" className="text-xs text-amber-500" aria-hidden="true" />
                  <span>{formattedRatingDisplay}</span>
                </div>
                <div className="text-[11px] font-semibold text-slate-500">
                  Buyer Rating
                </div>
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
