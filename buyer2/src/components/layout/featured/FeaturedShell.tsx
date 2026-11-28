import { memo } from "react";

import { FeaturedProducts } from "@/components/layout/featured/FeaturedProducts";
import { FeaturedProviders } from "@/components/layout/featured/FeaturedProviders";
import { FeaturedServices } from "@/components/layout/featured/FeaturedServices";
import { FeaturedShop } from "@/components/layout/featured/FeaturedShop";
import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";
import { AppIcon } from "@/components/ui/AppIcon";

export interface FeaturedShellProps {
  shopsData: ShopData[];
  productsData: ProductData[];
  providersData: ServiceProviderData[];
  servicesData: ServiceData[];
  heading?: string;
  subheading?: string;
  className?: string;
}

export const FeaturedShell = memo(function FeaturedShell({
  shopsData,
  productsData,
  providersData,
  servicesData,
  heading = "Featured Marketplace",
  subheading = "Discover standout storefronts, hot products, top freelancers, and trending services selected for exceptional quality and buyer trust.",
  className = "",
}: FeaturedShellProps) {
  return (
    <section
      role="region"
      aria-label="Featured Marketplace Highlights"
      className={`bg-slate-50/60 py-5 sm:py-6 lg:py-8 ${className}`.trim()}
    >
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <header className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-2xs">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 to-orange-50 px-3 py-0.5 text-xs font-black uppercase tracking-wider text-amber-900 shadow-2xs">
            <AppIcon name="sparkles" className="text-amber-500 text-[11px]" aria-hidden="true" />
            <span>Curated Highlights</span>
          </div>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl lg:text-[2rem]">
            {heading}
          </h1>
          <p className="mt-2 max-w-3xl text-xs sm:text-sm lg:text-base font-medium text-slate-600 leading-relaxed">
            {subheading}
          </p>
        </header>

        <div className="mt-6 space-y-8 sm:space-y-10 lg:mt-8 lg:space-y-12">
          <FeaturedShop shopsData={shopsData} productsData={productsData} />
          <FeaturedProducts productsData={productsData} />
          <FeaturedProviders
            providersData={providersData}
            servicesData={servicesData}
            shopsData={shopsData}
            productsData={productsData}
          />
          <FeaturedServices servicesData={servicesData} />
        </div>
      </div>
    </section>
  );
});

export default FeaturedShell;
