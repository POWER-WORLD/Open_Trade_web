import { ShopCard } from "@/features/shop/components/ShopCard";
import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProviders } from "@/lib/providerData";
import { getAllShops } from "@/lib/shopData";

const logoBgPalette = ["bg-indigo-600", "bg-emerald-600", "bg-rose-600", "bg-amber-600", "bg-cyan-600", "bg-violet-600"];

export default async function HomePage() {
  const shops = await getAllShops();
  const providers = await getAllProviders();

  return (
    <MainSiteShell
      shopsData={shops}
      providersData={providers}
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
            key={shop.id}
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
          />
        ))
      )}
    </MainSiteShell>
  );
}

