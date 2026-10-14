import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedProviders } from "@/components/layout/featured/featuredSelection";
import { ServiceProvidersCard } from "@/features/providers/components/ServiceProvidersCard";
import type { ServiceProviderData } from "@/types/provider";
import type { ProductData } from "@/types/product";
import type { ServiceData } from "@/types/service";
import type { ShopData } from "@/types/shop";

type FeaturedProvidersProps = {
  providersData: ServiceProviderData[];
  servicesData?: ServiceData[];
  shopsData?: ShopData[];
  productsData?: ProductData[];
};

const logoBgPalette = ["bg-indigo-600", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-violet-600"];

export function FeaturedProviders({ providersData, servicesData, shopsData, productsData }: FeaturedProvidersProps) {
  const featuredProviders = getFeaturedProviders(providersData);

  return (
    <FeaturedSection
      title="Featured Providers"
      subtitle="Verified professionals and teams with proven delivery, response quality, and client trust."
      isShopSection
    >
      {featuredProviders.map((provider, idx) => {
        const service_areas = (provider.serviceAreas ?? []).map((area) => area.toLowerCase());
        const providerType = service_areas.some((area) => area.includes("remote") || area.includes("global")) ? "online_service" : "local_service";
        const providerServices = (servicesData ?? []).filter(
          (s) => s.provider_id === provider.provider_id || (provider.seller_id && s.seller_id === provider.seller_id)
        );

        // Analyze seller information to accurately determine SERVICE_SELLER vs HYBRID_SELLER
        const sellerId = provider.seller_id || provider.sellerId;
        const hasProducts = (productsData ?? []).some(
          (p) => (sellerId && p.seller_id === sellerId) || p.shop_id === provider.provider_id
        );
        const hasShop = (shopsData ?? []).some(
          (sh) => (sellerId && sh.seller_id === sellerId) || sh.shop_id === provider.provider_id
        );
        const isHybrid =
          Boolean(hasProducts || hasShop) ||
          Boolean(provider.shop_type?.toLowerCase().includes("hybrid")) ||
          Boolean(provider.shopType?.toLowerCase().includes("hybrid")) ||
          Boolean(provider.seller_type?.toLowerCase().includes("hybrid")) ||
          Boolean(provider.sellerType?.toLowerCase().includes("hybrid")) ||
          Boolean(provider.business?.type?.toLowerCase().includes("hybrid")) ||
          Boolean(provider.provider?.role?.toLowerCase().includes("hybrid"));
        const resolvedSellerType = isHybrid ? "HYBRID_SELLER" : "SERVICE_SELLER";

        return (
          <div key={provider.provider_id} className="transition-transform duration-200 hover:-translate-y-1">
            <ServiceProvidersCard
              provider_id={provider.provider_id}
              seller_id={provider.seller_id}
              provider_name={provider.provider_name}
              provider_logo_url={provider.provider_logo_url}
              provider_banner_url={provider.provider_banner_url}
              provider_description={provider.provider_description}
              provider_experience={provider.provider_experience}
              provider_rating={provider.provider_rating}
              providerId={provider.provider_id}
              slug={provider.slug || provider.provider_id}
              bannerImage={provider.provider_banner_url || provider.media.bannerImage}
              avatarImage={provider.provider_logo_url || provider.media.logoImage || provider.provider?.avatar}
              avatarBg={logoBgPalette[idx % logoBgPalette.length]}
              avatarText={provider.provider_name.slice(0, 2).toUpperCase()}
              name={provider.provider_name}
              providerType={providerType}
              shop_type={resolvedSellerType}
              seller_type={resolvedSellerType}
              isHybrid={isHybrid}
              serviceCategory={provider.categories[0]?.toLowerCase().replace(/[^a-z0-9]+/g, "_")}
              specialty={provider.tagline || provider.provider_description || provider.description}
              rating={provider.provider_rating ?? provider.rating}
              reviewsCount={provider.reviewsCount}
              experience={provider.provider_experience ? `${provider.provider_experience} yrs` : (provider.stats?.yearsOfExperience ? `${provider.stats.yearsOfExperience} yrs` : undefined)}
              years_on_platform={provider.provider_experience || provider.stats?.yearsOfExperience}
              servicesList={providerServices}
              servicesCount={providerServices.length}
              services_count={providerServices.length}
              categories={provider.categories}
              jobsCompleted={provider.stats?.jobsCompleted}
              followers_count={provider.followersCount}
              distance={provider.distance}
              responseTime={provider.responseTime || provider.response_time || (provider.stats?.avgResponseTimeHours ? `< ${provider.stats.avgResponseTimeHours} hrs` : undefined)}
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
}
