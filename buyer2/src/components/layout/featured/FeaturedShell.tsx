import { FeaturedProducts } from "@/components/layout/featured/FeaturedProducts";
import { FeaturedProviders } from "@/components/layout/featured/FeaturedProviders";
import { FeaturedServices } from "@/components/layout/featured/FeaturedServices";
import { FeaturedShop } from "@/components/layout/featured/FeaturedShop";
import type { ProductData } from "@/types/product";
import type { ServiceProviderData } from "@/types/provider";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";

type FeaturedShellProps = {
  shopsData: ShopData[];
  productsData: ProductData[];
  providersData: ServiceProviderData[];
  servicesData: ServiceData[];
  heading?: string;
};

export function FeaturedShell({
  shopsData,
  productsData,
  providersData,
  servicesData,
  heading = "Featured Marketplace",
}: FeaturedShellProps) {
  return (
    <section className="bg-slate-50 py-5 sm:py-6 lg:py-8">
      <div className="mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 xl:px-6">
        <header className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Curated Highlights</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl lg:text-[2rem]">{heading}</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base">
            Discover standout shops, products, providers, and services selected for quality, performance, and buyer trust.
          </p>
        </header>

        <div className="mt-6 space-y-8 lg:mt-8 lg:space-y-10">
          <FeaturedShop shopsData={shopsData} />
          <FeaturedProducts productsData={productsData} />
          <FeaturedProviders providersData={providersData} servicesData={servicesData} shopsData={shopsData} productsData={productsData} />
          <FeaturedServices servicesData={servicesData} />
        </div>
      </div>
    </section>
  );
}
