import { memo, useMemo } from "react";

import { FeaturedSection } from "@/components/layout/featured/FeaturedSection";
import { getFeaturedShops } from "@/components/layout/featured/featuredSelection";
import { ShopCard } from "@/features/shop/components/ShopCard";
import type { ProductData } from "@/types/product";
import type { ShopData } from "@/types/shop";
import { calculateShopProductCount } from "@/lib/shopData";

export interface FeaturedShopProps {
  shopsData: ShopData[];
  productsData?: ProductData[];
}

const logoBgPalette = ["bg-amber-500", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-orange-500"];

export const FeaturedShop = memo(function FeaturedShop({ shopsData, productsData }: FeaturedShopProps) {
  const featuredShops = useMemo(() => getFeaturedShops(shopsData), [shopsData]);

  return (
    <FeaturedSection
      title="Featured Shops"
      subtitle="Curated storefronts with top ratings, verified merchant status, and strong marketplace momentum."
      badgeLabel="Verified Stores"
      isShopSection
    >
      {featuredShops.map((shop, idx) => {
        const productCount = calculateShopProductCount(shop, productsData);

        return (
          <div
            key={`featured-shop-${shop.shop_id}`}
            className="h-full w-full transition-transform duration-200 hover:-translate-y-1"
          >
            <ShopCard
              shop_id={shop.shop_id}
              seller_id={shop.seller_id}
              shop_name={shop.shop_name}
              shop_slug={shop.shop_slug}
              shop_logo_url={shop.shop_logo_url}
              shop_banner_url={shop.shop_banner_url}
              shop_description={shop.shop_description}
              slug={shop.shop_slug || shop.shop_id}
              bannerImage={shop.shop_banner_url || shop.media?.bannerImage}
              logoImage={shop.shop_logo_url || shop.media?.logoImage}
              logoBg={logoBgPalette[idx % logoBgPalette.length]}
              logoText={shop.shop_name.slice(0, 2).toUpperCase()}
              name={shop.shop_name}
              description={shop.shop_description || shop.description}
              tagline={shop.tagline}
              status={shop.status}
              rating={shop.rating ?? 0}
              reviewsCount={shop.reviewsCount ?? 0}
              productsCount={productCount}
              followersCount={shop.followersCount ?? 0}
              seller_full_name={shop.seller_full_name || shop.seller?.name || shop.seller?.fullName || shop.ownerName}
              sellerRole={shop.seller?.role || "Individual Seller"}
              categories={shop.categories}
              subcategories={shop.subcategories}
              shop_address={shop.shop_address || shop.contact?.address}
              shop_city={shop.shop_city || shop.contact?.city}
              shop_state={shop.shop_state || shop.contact?.state}
              shop_country={shop.shop_country || shop.contact?.country}
              shop_pin_code={shop.shop_pin_code}
              space_name={shop.shop_name}
              years_on_platform={shop.stats?.yearsInBusiness}
              distance={shop.distance}
              tags={shop.tags}
              isVerified={shop.isVerified}
              verificationLevel={shop.verificationLevel}
              actionLabel="Visit Shop"
              fluidLayout
            />
          </div>
        );
      })}
    </FeaturedSection>
  );
});

export default FeaturedShop;
