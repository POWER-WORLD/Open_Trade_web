import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedProviders } from "@/components/layout/featured/featuredSelection";
import { ServiceProvidersCard } from "@/features/providers/components/ServiceProvidersCard";
import type { ServiceProviderData } from "@/types/provider";

type FeaturedProvidersProps = {
  providersData: ServiceProviderData[];
};

const logoBgPalette = ["bg-indigo-600", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-violet-600"];

export function FeaturedProviders({ providersData }: FeaturedProvidersProps) {
  const featuredProviders = getFeaturedProviders(providersData);

  return (
    <FeaturedSection
      title="Featured Providers"
      subtitle="Verified professionals and teams with proven delivery, response quality, and client trust."
    >
      {featuredProviders.map((provider, idx) => {
        const service_areas = (provider.serviceAreas ?? []).map((area) => area.toLowerCase());
        const providerType = service_areas.some((area) => area.includes("remote") || area.includes("global")) ? "online_service" : "local_service";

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
              serviceCategory={provider.categories[0]?.toLowerCase().replace(/[^a-z0-9]+/g, "_")}
              specialty={provider.tagline || provider.provider_description || provider.description}
              rating={provider.provider_rating ?? provider.rating}
              reviewsCount={provider.reviewsCount}
              experience={provider.provider_experience ? `${provider.provider_experience} yrs` : (provider.stats?.yearsOfExperience ? `${provider.stats.yearsOfExperience} yrs` : undefined)}
              jobsCompleted={provider.stats?.jobsCompleted}
              responseTime={provider.stats?.avgResponseTimeHours ? `~${provider.stats.avgResponseTimeHours}h` : undefined}
              rateLabel={provider.pricing?.pricingType === "fixed" ? "Project" : "From"}
              tags={provider.tags}
              actionLabel="View Provider"
              fluidLayout
            />
          </div>
        );
      })}
    </FeaturedSection>
  );
}
