"use client";

import { memo, useCallback, useMemo, useState } from "react";
import Image from "next/image";

import { HeroBannerShell } from "@/components/layout/hero/HeroBannerShell";
import { MainAreaShell } from "@/components/layout/main/MainAreaShell";
import { MainSectionShell } from "@/components/layout/main/MainSectionShell";
import { IndividualShopSidebar } from "@/components/layout/sidebar/IndividualShopSidebar";
import { SidebarShell } from "@/components/layout/sidebar/SidebarShell";
import { IndividualShopProviderBanner } from "@/features/home/components/IndividualShopProviderBanner";
import { ProductCard } from "@/features/products/components/ProductCard";
import { PRODUCT_CARD_GRID_CLASS } from "@/constants/cardLayout";
import type { ProductData } from "@/types/product";
import type { ShopData } from "@/types/shop";
import { getShopProductDetailHref } from "@/utils/detailRoutes";
import { EntityReviewsSection } from "@/features/reviews/components/EntityReviewsSection";
import { formatMoney } from "@/utils/formatters";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

type IndividualShopShellProps = {
  shop: ShopData;
  productsData?: ProductData[];
  onBackToBrowse: () => void;
};

const getSearchText = (product: ProductData) =>
  `${product.product_name || product.name || ""} ${product.brand || ""} ${product.category || ""} ${product.subCategory || ""} ${product.product_description || product.description || ""} ${(product.tags || []).join(" ")}`;

const getCategory = (product: ProductData) =>
  (product.category || product.product_category_id || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const getRating = (product: ProductData) => product.rating ?? 0;

const getPrice = (product: ProductData) =>
  ((product.product_discount_price ?? 0) > 0 ? (product.product_discount_price ?? 0) : (product.product_price ?? product.pricing?.price ?? 0));

const getAvailability = (product: ProductData) =>
  product.stock?.inStock ?? ((product.product_stock_quantity ?? 0) > 0);

export const IndividualShopShell = memo(function IndividualShopShell({
  shop,
  productsData,
  onBackToBrowse,
}: IndividualShopShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const handleOpenMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(true);
  }, []);

  const handleCloseMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(false);
  }, []);

  const shopScopedProducts = useMemo(() => {
    if (!productsData?.length) {
      return [];
    }

    const target_shop_id = shop.shop_id || shop.id;
    return productsData.filter((product) => {
      const p_shop_id = product.shop_id;
      const matchesShop = Boolean(target_shop_id && p_shop_id && String(p_shop_id).toLowerCase() === String(target_shop_id).toLowerCase());
      const matchesSeller = Boolean(shop.seller_id && product.seller_id && String(product.seller_id).toLowerCase() === String(shop.seller_id).toLowerCase());
      return matchesShop || matchesSeller;
    });
  }, [productsData, shop]);

  const shopProductCategories = useMemo(() => {
    const rawCategories = Array.from(new Set(shopScopedProducts.map((p) => p.category).filter((cat): cat is string => Boolean(cat))));
    return rawCategories.map((cat) => ({
      value: cat.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""),
      label: cat.replace(/[_\s]+/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
    }));
  }, [shopScopedProducts]);

  const renderCard = useCallback(
    (product: ProductData, idx: number) => {
      const hasDiscount = product.product_discount_price > 0 && product.product_discount_price < product.product_price;
      const discountPercent = product.pricing?.discountPercent ?? (hasDiscount && product.product_price > 0 ? Math.round(((product.product_price - product.product_discount_price) / product.product_price) * 100) : 0);
      const shippingDays = product.shipping?.estimatedDays || "3-5";
      const shippingText = product.shipping?.freeShipping
        ? `Free shipping · ${shippingDays} days`
        : `Standard delivery · ${shippingDays} days`;
      const stockQuantity = product.stock?.quantity ?? product.product_stock_quantity ?? 0;
      const stockText = (product.stock?.inStock ?? (stockQuantity > 0)) ? `${stockQuantity} left` : "Out of stock";
      const currency = product.pricing?.currency || "INR";

      return (
        <ProductCard
          key={`${product.product_id}-${idx}`}
          product_id={product.product_id}
          product_name={product.product_name}
          product_price={product.product_price}
          product_discount_price={product.product_discount_price}
          product_images={product.product_images}
          shop_name={shop.shop_name}
          shop_id={shop.shop_id}
          seller_id={shop.seller_id}
          href={getShopProductDetailHref(shop.shop_slug || shop.shop_id, product.product_id)}
          image={product.product_images?.[0] || product.media?.thumbnail}
          logoImage={shop.shop_logo_url || shop.media?.logoImage}
          discountBadge={hasDiscount && discountPercent > 0 ? `${discountPercent}% OFF` : undefined}
          storeName={shop.shop_name}
          title={product.product_name}
          rating={product.rating ?? 0}
          reviewsCount={product.reviewsCount ?? 0}
          soldCount={product.soldCount ?? 0}
          price={formatMoney(hasDiscount ? product.product_discount_price : product.product_price, currency)}
          oldPrice={hasDiscount ? formatMoney(product.product_price, currency) : undefined}
          shippingText={shippingText}
          stockText={stockText}
          isVerified={shop.isVerified}
          verificationLevel={shop.verificationLevel}
          actionLabel="View Product"
        />
      );
    },
    [shop],
  );

  const resolvedRating = typeof shop.rating === "number" && !Number.isNaN(shop.rating) && shop.rating >= 0
    ? shop.rating
    : (shop.rating && !Number.isNaN(Number(shop.rating)) ? Number(shop.rating) : 0);
  const resolvedReviewsCount = typeof shop.reviewsCount === "number" && !Number.isNaN(shop.reviewsCount) && shop.reviewsCount >= 0
    ? shop.reviewsCount
    : (shop.reviewsCount && !Number.isNaN(Number(shop.reviewsCount)) ? Number(shop.reviewsCount) : 0);
  const totalListedProducts = shopScopedProducts.length > 0
    ? shopScopedProducts.length
    : (typeof shop.stats?.productsCount === "number" && !Number.isNaN(shop.stats.productsCount) ? Math.max(0, shop.stats.productsCount) : 0);

  return (
    <>
      <HeroBannerShell>
        <IndividualShopProviderBanner viewMode="shopDetail" entity={shop} backHref="/shops" onBackToBrowse={onBackToBrowse} />
      </HeroBannerShell>

      <MainAreaShell>
        <SidebarShell variant="panel" mobileOpen={mobileSidebarOpen} onClose={handleCloseMobileSidebar} title="Shop Overview" icon="fa-solid fa-store">
          <IndividualShopSidebar shop={shop} />
        </SidebarShell>

        <MainSectionShell
          enableUniversal
          showFilterBar
          activeType="products"
          dataList={shopScopedProducts}
          cardsClassName={PRODUCT_CARD_GRID_CLASS}
          supportsCategoryFilter
          categoryOptions={shopProductCategories}
          supportsPriceFilter
          supportsAvailabilityFilter
          showCategoryFilter={shopProductCategories.length > 0}
          showRatingFilter
          showAvailabilityFilter
          titleOverride={`Products by ${shop.shop_name}`}
          breadcrumbsOverride={["Home", "Shops", shop.shop_name]}
          nounLabelOverride="products"
          defaultItemsPerPage={20}
          sidebarToggleLabel="Shop Overview"
          onToggleSidebar={handleOpenMobileSidebar}
          getSearchText={getSearchText}
          getCategory={getCategory}
          getRating={getRating}
          getPrice={getPrice}
          getAvailability={getAvailability}
          emptyState={<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 lg:p-7">No products available for this shop.</div>}
          headerContext={
            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
              <div className="relative h-7 w-7 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                <Image
                  src={shop.shop_logo_url || shop.media?.logoImage || "/images/placeholder-store-banner.jpg"}
                  alt={shop.shop_name}
                  fill
                  sizes="28px"
                  className="object-cover"
                  unoptimized={shouldUnoptimizeImage(shop.shop_logo_url || shop.media?.logoImage || "/images/placeholder-store-banner.jpg")}
                />
              </div>
              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">{resolvedRating.toFixed(1)}</span> rating ({resolvedReviewsCount} {resolvedReviewsCount === 1 ? "review" : "reviews"}) · {totalListedProducts} {totalListedProducts === 1 ? "listed product" : "listed products"}
              </p>
            </div>
          }
          renderCard={renderCard}
        />
      </MainAreaShell>
      {/* shop reviews */}
      <div className="mx-auto w-full max-w-[1920px] px-4 pb-6 sm:px-5 lg:px-6 xl:px-7">
        <EntityReviewsSection
          entityType="shop"
          entityId={shop.shop_id}
          shop_id={shop.shop_id}
          seller_id={shop.seller_id}
        />
      </div>
    </>
  );
});
