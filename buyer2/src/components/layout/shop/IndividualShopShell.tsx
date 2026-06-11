"use client";

import { useMemo, useState } from "react";
import Image from "next/image";

import { HeroBannerShell } from "@/components/layout/hero/HeroBannerShell";
import { MainAreaShell } from "@/components/layout/main/MainAreaShell";
import { MainSectionShell } from "@/components/layout/main/MainSectionShell";
import { IndividualShopSidebar } from "@/components/layout/sidebar/IndividualShopSidebar";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { IndividualShopProviderBanner } from "@/features/home/components/IndividualShopProviderBanner";
import { ProductCard } from "@/features/products/components/ProductCard";
import type { ProductData } from "@/types/product";
import type { ShopData } from "@/types/shop";
import { getShopProductDetailHref } from "@/utils/detailRoutes";
import { EntityReviewsSection } from "@/features/reviews/components/EntityReviewsSection";

type IndividualShopShellProps = {
  shop: ShopData;
  productsData?: ProductData[];
  onBackToBrowse: () => void;
};

const formatMoney = (value: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);

export function IndividualShopShell({ shop, productsData, onBackToBrowse }: IndividualShopShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const shopScopedProducts = useMemo(() => {
    if (!productsData?.length) {
      return [];
    }

    return productsData.filter((product) => product.shopId === shop.id);
  }, [productsData, shop.id]);

  return (
    <>
      <HeroBannerShell>
        <IndividualShopProviderBanner viewMode="shopDetail" entity={shop} backHref="/shops" onBackToBrowse={onBackToBrowse} />
      </HeroBannerShell>

      <MainAreaShell>
        <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} title="Shop Overview" icon="fa-solid fa-store">
          <IndividualShopSidebar shop={shop} />
        </SidebarShell>

        <MainSectionShell
          enableUniversal
          activeType="products"
          dataList={shopScopedProducts}
          cardsClassName="gap-3"
          supportsPriceFilter
          supportsAvailabilityFilter
          showRatingFilter={false}
          showAvailabilityFilter
          titleOverride={`Products by ${shop.name}`}
          breadcrumbsOverride={["Home", "Shops", shop.name]}
          nounLabelOverride="products"
          defaultItemsPerPage={20}
          sidebarToggleLabel="Shop Overview"
          onToggleSidebar={() => setMobileSidebarOpen(true)}
          getSearchText={(product) => `${product.name} ${product.brand} ${product.category} ${product.subCategory} ${product.description} ${product.tags.join(" ")}`}
          getRating={(product) => product.rating}
          getPrice={(product) => (product.pricing.discountPrice > 0 ? product.pricing.discountPrice : product.pricing.price)}
          getAvailability={(product) => product.stock.inStock}
          emptyState={<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 lg:p-7">No products available for this shop.</div>}
          headerContext={
            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <div className="relative h-7 w-7 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                <Image src={shop.media.logoImage} alt={shop.name} fill sizes="28px" className="object-cover" unoptimized />
              </div>
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">{shop.rating.toFixed(1)}</span> rating · {shop.stats.productsCount} listed products
              </p>
            </div>
          }
          renderCard={(product, idx) => {
            const hasDiscount = product.pricing.discountPrice > 0 && product.pricing.discountPrice < product.pricing.price;
            const shippingText = product.shipping.freeShipping ? `Free shipping · ${product.shipping.estimatedDays} days` : `$4.99 shipping · ${product.shipping.estimatedDays} days`;
            const stockText = product.stock.inStock ? `${product.stock.quantity} left` : "Out of stock";

            return (
              <ProductCard
                key={`${product.id}-${idx}`}
                href={getShopProductDetailHref(shop.slug, product.id)}
                image={product.media.thumbnail}
                logoImage={shop.media.logoImage}
                discountBadge={hasDiscount ? `${product.pricing.discountPercent}% OFF` : undefined}
                storeName={shop.name}
                title={product.name}
                rating={product.rating}
                reviewsCount={product.reviewsCount}
                soldCount={product.soldCount}
                price={formatMoney(hasDiscount ? product.pricing.discountPrice : product.pricing.price, product.pricing.currency)}
                oldPrice={hasDiscount ? formatMoney(product.pricing.price, product.pricing.currency) : undefined}
                shippingText={shippingText}
                stockText={stockText}
                isVerified={shop.isVerified}
                verificationLevel={shop.verificationLevel}
                actionLabel="View Product"
              />
            );
          }}
        />
      </MainAreaShell>
      {/* shop reviews */}
      <div className="mx-auto w-full max-w-[1920px] px-4 pb-6 sm:px-5 lg:px-6 xl:px-7">
        <EntityReviewsSection
          entityType="shop"
          entityId={shop.id}
          shopId={shop.id}
          sellerId={shop.sellerId}
        />
      </div>
    </>
  );
}
