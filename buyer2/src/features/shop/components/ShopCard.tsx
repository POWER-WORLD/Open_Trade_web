"use client";

import { useRouter } from "next/navigation";
import { memo, useState } from "react";

import { AppIcon } from "@/components/ui/AppIcon";
import { CARD_PRIMARY_CTA_CLASS, CardWrapper } from "@/components/ui/CardWrapper";
import { EcomImage } from "@/components/ui/EcomImage";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { getShopDetailHref } from "@/utils/detailRoutes";
import {
  formatProductsCount,
  formatRating,
  formatReviewsCount,
  resolveDeterministicDistance,
} from "@/utils/formatters";

export type ShopCardProps = {
  slug?: string;
  bannerImage?: string;
  logoImage?: string;
  logoBg?: string;
  logoText?: string;
  name?: string;
  description?: string;
  tagline?: string;
  status?: string;
  rating?: string | number;
  reviewsCount?: string | number;
  productsCount?: string | number;
  followersCount?: string | number;
  tags?: { name: string; color: string }[];
  isVerified?: boolean;
  verificationLevel?: string;
  onVisitShop?: () => void;
  href?: string;
  actionLabel?: string;
  fluidLayout?: boolean;

  // Canonical standardized props
  shop_id?: string;
  seller_id?: string;
  shop_name?: string;
  space_name?: string;
  shop_slug?: string;
  shop_logo_url?: string;
  shop_banner_url?: string;
  shop_description?: string;
  shop_status?: string;
  shop_address?: string;
  shop_city?: string;
  shop_state?: string;
  shop_country?: string;
  shop_village?: string;
  village?: string;
  city?: string;
  shop_pin_code?: string;
  pin_code?: string;
  postal_code?: string;
  distance?: string;
  fullAddress?: string;
  full_address?: string;

  // Seller identity & design props matching modern glassmorphic UI
  sellerType?: string;
  seller_type?: string;
  sellerName?: string;
  seller_name?: string;
  seller_full_name?: string;
  sellerRole?: string;
  categories?: string[];
  subcategories?: string[];
  shopType?: string;
  shop_type?: string;
  discountBadge?: string;
  discount_badge?: string;
  yearsOnPlatform?: string | number;
  years_on_platform?: string | number;
  locationText?: string;
  location_text?: string;
  onMessage?: () => void;
  onWatchlist?: () => void;
};

const fallbackBannerImage = "/images/placeholder-store-banner.jpg";

export const ShopCard = memo(function ShopCard({
  slug = "",
  bannerImage,
  logoImage,
  logoText = "",
  name = "",
  description = "",
  tagline,
  rating,
  reviewsCount,
  productsCount,
  isVerified = false,
  onVisitShop,
  href,
  actionLabel = "Visit Shop",
  shop_id,
  shop_name,
  space_name,
  shop_slug,
  shop_logo_url,
  shop_banner_url,
  shop_description,
  shop_city,
  shop_village,
  village,
  city,
  shop_pin_code,
  pin_code,
  postal_code,
  distance,
  sellerType,
  seller_type,
  sellerName,
  seller_name,
  seller_full_name,
  sellerRole,
  categories,
  shopType,
  shop_type,
  locationText,
  location_text,
}: ShopCardProps) {
  const resolved_shop_id = shop_id || "";
  const resolvedSlug = shop_slug || slug || resolved_shop_id;
  const resolvedBannerImage = shop_banner_url || bannerImage?.trim() || fallbackBannerImage;
  const resolvedLogoImage = (shop_logo_url || logoImage || "").trim();

  // 1. Primary Title: Shop or Space Name (placed on the prominent card position)
  const resolvedShopOrSpaceName =
    shop_name ||
    space_name ||
    name ||
    "Shop";

  // 2. Seller Name for subtitle attribution
  const resolvedSellerName =
    seller_full_name ||
    seller_name ||
    sellerName ||
    "";

  // 3. Subtitle below Shop Name: e.g. "by Pawan Kumar" or tagline
  const resolvedSellerSubtitle = resolvedSellerName
    ? `by ${resolvedSellerName}`
    : (tagline || shop_description || description || "Verified Store");

  // 4. Seller Type on the top-left badge
  const rawSellerType = (
    seller_type ||
    sellerType ||
    shop_type ||
    shopType ||
    sellerRole ||
    categories?.[0] ||
    ""
  ).trim();
  const normalizedType = rawSellerType.toLowerCase();
  const resolvedSellerTypeBadge = normalizedType.includes("hybrid")
    ? "Hybrid Store"
    : normalizedType.includes("service")
    ? "Service Provider"
    : rawSellerType && !normalizedType.includes("goods")
    ? rawSellerType.replace(/[_-]+/g, " ")
    : "Retail Shop";

  // 5. Stats formatting (honest real counts, no fake defaults)
  const resolvedRating = formatRating(rating);
  const resolvedReviewsCount = formatReviewsCount(reviewsCount);
  const resolvedProductsCount = formatProductsCount(productsCount);

  // 6. Location: city or village with pincode and distance
  const resolvedCityOrVillage =
    shop_village ||
    village ||
    shop_city ||
    city ||
    "";

  const resolvedPinCode =
    shop_pin_code ||
    pin_code ||
    postal_code ||
    "";

  const resolvedDistance = resolveDeterministicDistance(
    resolved_shop_id || resolvedSlug || resolvedShopOrSpaceName,
    distance
  );

  let resolvedLocation = "";
  if (location_text || locationText) {
    const rawLoc = (location_text || locationText || "").trim();
    if (rawLoc.includes("•")) {
      const parts = rawLoc.split("•");
      const dist = parts[1]?.trim() || resolvedDistance;
      const addr = parts[0]?.trim() || "";
      resolvedLocation = `${addr}${dist ? ` • ${dist}` : ""}`;
    } else if (rawLoc.includes("|")) {
      const parts = rawLoc.split("|");
      const dist = parts[1]?.trim() || resolvedDistance;
      const addr = parts[0]?.trim() || "";
      resolvedLocation = `${addr}${dist ? ` • ${dist}` : ""}`;
    } else {
      resolvedLocation = `${rawLoc} • ${resolvedDistance}`;
    }
  } else if (resolvedCityOrVillage) {
    resolvedLocation = `${resolvedCityOrVillage}${resolvedPinCode ? ` - ${resolvedPinCode}` : ""} • ${resolvedDistance}`;
  } else {
    resolvedLocation = `Location not specified • ${resolvedDistance}`;
  }

  const shopHref = href ?? getShopDetailHref(resolvedSlug);
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);

  const handleVisitShop = () => {
    onVisitShop?.();
    setIsNavigating(true);
    router.push(shopHref);
  };

  return (
    <CardWrapper surface="default" hoverEffect="lift" className="group relative min-w-[280px] sm:min-w-[300px]">
      {/* Top Banner Image & Seller Type Badge */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-2xl bg-slate-100">
        <EcomImage
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          src={resolvedBannerImage}
          alt={resolvedShopOrSpaceName}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1536px) 33vw, 25vw"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />

        <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg border border-white/60 bg-white/90 px-2.5 py-1 text-[10px] font-bold tracking-wide text-slate-900 shadow-xs backdrop-blur-md">
          <AppIcon name="store" className="h-3.5 w-3.5 shrink-0 text-slate-800" aria-hidden="true" />
          <span>{resolvedSellerTypeBadge}</span>
        </div>
      </div>

      {/* Content Area matching ServicesCard height & padding */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        {/* Shop Identity Row */}
        <div className="relative z-10 flex min-h-[4rem] items-center gap-3">
          <div className="-mt-10 sm:-mt-11 relative shrink-0 self-start rounded-full p-[2.5px] bg-gradient-to-b from-white via-slate-200 to-slate-400 shadow-md ring-1 ring-white/80">
            <div className="relative h-14 w-14 sm:h-[60px] sm:w-[60px] overflow-hidden rounded-full bg-gradient-to-br from-[#1e2633] via-[#2a3545] to-[#141b24] flex items-center justify-center border border-slate-500/25">
              {resolvedLogoImage ? (
                <EcomImage
                  src={resolvedLogoImage}
                  alt={`${resolvedShopOrSpaceName} logo`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center rounded-full border border-white/25 text-lg font-extrabold tracking-tight text-slate-100">
                  {logoText || resolvedShopOrSpaceName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1 flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-base font-bold tracking-tight text-slate-900 leading-snug">
                {resolvedShopOrSpaceName}
              </h3>
              {isVerified && (
                <span title="Verified Shop" aria-label="Verified Shop" className="shrink-0 text-sky-600 inline-flex items-center">
                  <AppIcon name="circle-check" className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs font-medium text-slate-500 leading-tight">
              {resolvedSellerSubtitle}
            </p>
          </div>
        </div>

        {/* Rating & Key Metric Row */}
        <div className="flex min-h-[1.25rem] items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900">
            <AppIcon name="star" className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span>{resolvedRating}</span>
            <span className="font-normal text-slate-500">({resolvedReviewsCount})</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            <AppIcon name="box" className="h-3 w-3 text-slate-500" aria-hidden="true" />
            <span>{resolvedProductsCount} Products</span>
          </span>
        </div>

        {/* Location Line */}
        <div className="flex min-h-[1.5rem] items-center gap-1.5 text-xs font-medium text-slate-600">
          <AppIcon name="location-dot" className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">{resolvedLocation}</span>
        </div>

        {/* Primary Action */}
        <div className="mt-auto pt-1.5">
          <button
            type="button"
            onClick={handleVisitShop}
            disabled={isNavigating}
            aria-busy={isNavigating}
            className={`${CARD_PRIMARY_CTA_CLASS} w-full`}
          >
            {isNavigating && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />}
            <span>{isNavigating ? "Opening..." : actionLabel}</span>
          </button>
        </div>
      </div>
    </CardWrapper>
  );
});

ShopCard.displayName = "ShopCard";
