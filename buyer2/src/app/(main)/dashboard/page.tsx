import { ShopCard } from "@/features/shop/components/ShopCard";
import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getShopsPage, calculateShopProductCount } from "@/lib/shopData";
import { fetchPlatformCmsMetrics } from "@/utils/cmsMetrics";

const logoBgPalette = ["bg-amber-500", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-orange-500"];

export default async function HomePage() {
  const [shopsPage, metrics] = await Promise.all([
    getShopsPage({ limit: 12, compact: true }),
    fetchPlatformCmsMetrics(),
  ]);
  const shops = shopsPage.items;

  return (
    <MainSiteShell
      cardsClassName="!grid-cols-1 sm:!grid-cols-2 lg:!grid-cols-3 xl:!grid-cols-3 2xl:!grid-cols-4 gap-4 sm:gap-5"
      shopsData={shops}
      storesCount={shopsPage.total || metrics.verifiedMerchants || shops.length}
      productsCount={metrics.liveProducts}
      servicesCount={metrics.topServices}
      averageRating={metrics.platformRating}
      sidebar={
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          Browse top shops and open full storefronts with the Visit Shop button.
        </aside>
      }
      trending={
        <section className="mx-auto w-full max-w-[1920px] px-4 pb-6 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Trending slot: plug in shop-aware recommendations.</div>
        </section>
      }
    >
      {shops.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
          Marketplace data is temporarily unavailable. Please refresh in a moment.
        </div>
      ) : (
        shops.slice(0, 8).map((shop, idx) => (
          <ShopCard
            key={shop.shop_id}
            shop_id={shop.shop_id}
            shop_name={shop.shop_name}
            shop_slug={shop.shop_slug}
            shop_banner_url={shop.shop_banner_url}
            shop_logo_url={shop.shop_logo_url}
            shop_description={shop.shop_description}
            seller_id={shop.seller_id}
            shop_status={shop.shop_status}
            logoBg={logoBgPalette[idx % logoBgPalette.length]}
            logoText={shop.shop_name.slice(0, 2).toUpperCase()}
            rating={shop.rating ?? 0}
            reviewsCount={shop.reviewsCount ?? 0}
            productsCount={calculateShopProductCount(shop)}
            followersCount={shop.followersCount ?? 0}
            seller_full_name={shop.seller_full_name || shop.seller?.name || shop.seller?.fullName || shop.ownerName}
            seller_category={shop.seller?.role || "Individual Seller"}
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
          />
        ))
      )}
    </MainSiteShell>
  );
}
