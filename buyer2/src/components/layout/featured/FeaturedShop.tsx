import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedShops } from "@/components/layout/featured/featuredSelection";
import { ShopCard } from "@/features/shop/components/ShopCard";
import type { ShopData } from "@/types/shop";

type FeaturedShopProps = {
  shopsData: ShopData[];
};

const logoBgPalette = ["bg-indigo-600", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-violet-600"];

export function FeaturedShop({ shopsData }: FeaturedShopProps) {
  const featuredShops = getFeaturedShops(shopsData);

  return (
    <FeaturedSection
      title="Featured Shops"
      subtitle="Curated storefronts with top ratings, loyal customers, and strong marketplace momentum."
    >
      {featuredShops.map((shop, idx) => (
        <div key={shop.id} className="transition-transform duration-200 hover:-translate-y-1">
          <ShopCard
            shopId={shop.id}
            slug={shop.slug}
            bannerImage={shop.media.bannerImage}
            logoImage={shop.media.logoImage}
            logoBg={logoBgPalette[idx % logoBgPalette.length]}
            logoText={shop.name.slice(0, 2).toUpperCase()}
            name={shop.name}
            description={shop.description}
            tagline={shop.tagline}
            status={shop.status}
            rating={shop.rating}
            reviewsCount={shop.reviewsCount}
            productsCount={shop.stats.productsCount}
            followersCount={shop.followersCount}
            tags={shop.tags}
            isVerified={shop.isVerified}
            verificationLevel={shop.verificationLevel}
            actionLabel="Visit Shop"
            fluidLayout
          />
        </div>
      ))}
    </FeaturedSection>
  );
}
