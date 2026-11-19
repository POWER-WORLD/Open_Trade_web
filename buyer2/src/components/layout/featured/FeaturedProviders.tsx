import { memo, useMemo } from "react";

import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedProviders } from "@/components/layout/featured/featuredSelection";
import { ServiceProvidersCard } from "@/features/providers/components/ServiceProvidersCard";
import type { ServiceProviderData } from "@/types/provider";
import type { ProductData } from "@/types/product";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";
import {
  buildProviderCatalogIndex,
  getServicesForProvider,
  resolveProviderHybridStatus,
} from "@/utils/providerCatalogIndexing";

export interface FeaturedProvidersProps {
  providersData: ServiceProviderData[];
  servicesData?: ServiceData[];
  shopsData?: ShopData[];
  productsData?: ProductData[];
}

const logoBgPalette = ["bg-amber-500", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-orange-500"];

export const FeaturedProviders = memo(function FeaturedProviders({
  providersData,
  servicesData,
  shopsData,
  productsData,
}: FeaturedProvidersProps) {
  const featuredProviders = useMemo(() => getFeaturedProviders(providersData), [providersData]);
  const catalogIndex = useMemo(
    () => buildProviderCatalogIndex({ productsData, shopsData, servicesData }),
    [productsData, shopsData, servicesData],
  );

  return (
    <FeaturedSection
      title="Featured Providers"
      subtitle="Verified professional specialists and agencies with proven delivery metrics and stellar ratings."
      badgeLabel="Verified Freelancers"
      isShopSection
    >
      {featuredProviders.map((provider, idx) => {
        const service_areas = (provider.serviceAreas ?? []).map((area) => area.toLowerCase());
        const providerType = service_areas.some((area) => area.includes("remote") || area.includes("global"))
          ? "online_service"
          : "local_service";
        const providerServices = getServicesForProvider(provider, catalogIndex);
        const { isHybrid, resolvedSellerType } = resolveProviderHybridStatus(provider, catalogIndex);

        return (
          <div
            key={`featured-prov-${provider.provider_id}`}
            className="h-full w-full transition-transform duration-200 hover:-translate-y-1"
          >
            <ServiceProvidersCard
              provider_id={provider.provider_id}
              seller_id={provider.seller_id}
              provider_name={provider.provider_name}
              provider_logo_url={provider.provider_logo_url}
              provider_banner_url={provider.provider_banner_url}
              provider_description={provider.provider_description}
              provider_experience={provider.provider_experience}
              provider_rating={provider.provider_rating}
              slug={provider.slug || provider.provider_id}
              bannerImage={provider.provider_banner_url || provider.media?.bannerImage}
              avatarImage={provider.provider_logo_url || provider.media?.logoImage || provider.provider?.avatar}
              avatarBg={logoBgPalette[idx % logoBgPalette.length]}
              avatarText={provider.provider_name.slice(0, 2).toUpperCase()}
              name={provider.provider_name}
              providerType={providerType}
              shop_type={resolvedSellerType}
              seller_type={resolvedSellerType}
              isHybrid={isHybrid}
              serviceCategory={(provider.seller_space_categories?.[0] || "").toLowerCase().replace(/[^a-z0-9]+/g, "_")}
              specialty={provider.tagline || provider.provider_description || provider.description}
              rating={provider.provider_rating ?? provider.rating}
              reviewsCount={provider.reviewsCount}
              experience={
                provider.provider_experience
                  ? `${provider.provider_experience} yrs`
                  : provider.stats?.yearsOfExperience
                    ? `${provider.stats.yearsOfExperience} yrs`
                    : undefined
              }
              years_on_platform={provider.provider_experience || provider.stats?.yearsOfExperience}
              servicesList={providerServices}
              servicesCount={providerServices.length}
              services_count={providerServices.length}
              categories={provider.seller_space_categories}
              jobsCompleted={provider.stats?.jobsCompleted}
              followers_count={provider.followersCount}
              distance={provider.distance}
              responseTime={
                provider.responseTime ||
                provider.response_time ||
                (provider.stats?.avgResponseTimeHours ? `< ${provider.stats.avgResponseTimeHours} hrs` : undefined)
              }
              rateLabel={provider.pricing?.pricingType === "fixed" ? "Project" : "From"}
              address={provider.contact?.address}
              city={provider.contact?.city}
              state={provider.contact?.state}
              country={provider.contact?.country}
              tags={provider.tags}
              actionLabel="Visit Provider"
              fluidLayout
            />
          </div>
        );
      })}
    </FeaturedSection>
  );
});

export default FeaturedProviders;
