"use client";

import { useRouter } from "next/navigation";
import { memo, useState } from "react";

import { AppIcon } from "@/components/ui/AppIcon";
import { CARD_PRIMARY_CTA_CLASS, CardWrapper } from "@/components/ui/CardWrapper";
import { EcomImage } from "@/components/ui/EcomImage";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { getProviderDetailHref } from "@/utils/detailRoutes";
import {
  formatReviewsCount,
  resolveDeterministicDistance,
} from "@/utils/formatters";

export type ServiceProvidersCardProps = {
  // Canonical props
  slug?: string;
  bannerImage?: string;
  avatarBg?: string;
  avatarText?: string;
  avatarImage?: string;
  logoImage?: string;
  logoText?: string;
  name?: string;
  providerType?: string;
  tagline?: string;
  description?: string;
  status?: string;
  rating?: string | number;
  reviewsCount?: string | number;
  experience?: string | number;
  responseTime?: string;
  response_time?: string;
  rateLabel?: string;
  rate?: string | number;
  tags?: { name: string; color?: string }[];
  categories?: string[];
  subcategories?: string[];
  isVerified?: boolean;
  verificationLevel?: string;
  onBook?: () => void;
  onViewProvider?: () => void;
  onVisitProvider?: () => void;
  href?: string;
  actionLabel?: string;
  fluidLayout?: boolean;

  // Canonical standardized props (SSOT)
  provider_id?: string;
  seller_id?: string;
  provider_name?: string;
  provider_email?: string;
  provider_phone_number?: string;
  provider_logo_url?: string;
  provider_banner_url?: string;
  provider_description?: string;
  provider_experience?: number | string;
  provider_rating?: number | string;
  provider_status?: string;

  // Shop / Seller Type & Seller Information
  shop_type?: string;
  shopType?: string;
  sellerType?: string;
  seller_type?: string;
  sellerRole?: string;
  seller_role?: string;
  businessType?: string;
  business_type?: string;
  seller?: {
    role?: string;
    type?: string;
    seller_type?: string;
    shop_type?: string;
  };
  business?: {
    type?: string;
    registration?: string;
  };
  isHybrid?: boolean;

  // Discount
  discountBadge?: string;
  discount_badge?: string;

  // Platform Stats
  yearsOnPlatform?: string | number;
  years_on_platform?: string | number;

  // Services
  servicesList?: Array<{
    service_id?: string;
    id?: string;
    service_name?: string;
    name?: string;
    service_price?: number;
    price?: number;
    categories?: string[];
    subcategories?: string[];
  }> | string[];
  listedServices?: Array<{
    service_id?: string;
    id?: string;
    service_name?: string;
    name?: string;
    service_price?: number;
    price?: number;
    categories?: string[];
    subcategories?: string[];
  }> | string[];
  services?: Array<{
    service_id?: string;
    id?: string;
    service_name?: string;
    name?: string;
    service_price?: number;
    price?: number;
  }> | string[];
  servicesCount?: string | number;
  services_count?: string | number;
  servicesTypes?: string | number;
  services_types?: string | number;

  // Jobs & Followers
  jobsCompleted?: string | number;
  jobs_completed?: string | number;
  followersCount?: string | number;
  followers_count?: string | number;

  // Location
  distance?: string;
  locationText?: string;
  location_text?: string;
  fullAddress?: string;
  full_address?: string;
  address?: string;
  provider_address?: string;
  city?: string;
  provider_city?: string;
  state?: string;
  provider_state?: string;
  provider_country?: string;
  country?: string;
  pin_code?: string;
  provider_pin_code?: string;
  postal_code?: string;

  // Interaction
  onMessage?: () => void;
  onWatchlist?: () => void;
  onAddToWishlist?: () => void;
};

const fallbackBannerImage = "/images/placeholder-provider-banner.jpg";

function resolveSellerTypeBadge(params: {
  shop_type?: string;
  shopType?: string;
  seller_type?: string;
  sellerType?: string;
  sellerRole?: string;
  seller_role?: string;
  businessType?: string;
  business_type?: string;
  seller?: {
    role?: string;
    type?: string;
    seller_type?: string;
    shop_type?: string;
  };
  business?: {
    type?: string;
  };
  isHybrid?: boolean;
}): "Service Provider" | "Hybrid Store" {
  if (params.isHybrid) {
    return "Hybrid Store";
  }

  const valuesToCheck = [
    params.shop_type,
    params.shopType,
    params.seller_type,
    params.sellerType,
    params.sellerRole,
    params.seller_role,
    params.businessType,
    params.business_type,
    params.seller?.role,
    params.seller?.type,
    params.seller?.seller_type,
    params.seller?.shop_type,
    params.business?.type,
  ];

  for (const val of valuesToCheck) {
    if (!val) continue;
    const str = String(val).toLowerCase().trim();
    if (str.includes("hybrid")) {
      return "Hybrid Store";
    }
  }

  return "Service Provider";
}

function buildResolvedLocation(params: {
  fullAddress?: string;
  full_address?: string;
  provider_address?: string;
  address?: string;
  location_text?: string;
  locationText?: string;
  provider_city?: string;
  city?: string;
  provider_state?: string;
  state?: string;
  provider_country?: string;
  country?: string;
  provider_pin_code?: string;
  pin_code?: string;
  postal_code?: string;
  distance?: string;
  seedId?: string;
}): { shortLocation: string; fullAddress: string; distanceBadge: string } {
  const explicitFull = (params.full_address || params.fullAddress || "").trim();
  const rawLoc = (params.location_text || params.locationText || "").trim();

  let baseAddress = (params.provider_address || params.address || "").trim();
  const city = (params.provider_city || params.city || "").trim();
  const state = (params.provider_state || params.state || "").trim();
  const country = (params.provider_country || params.country || "").trim();
  const pin = (
    params.provider_pin_code ||
    params.pin_code ||
    params.postal_code ||
    ""
  ).trim();

  let extractedDist = (params.distance || "").trim();
  if (rawLoc) {
    if (rawLoc.includes("•")) {
      const parts = rawLoc.split("•").map((p) => p.trim());
      if (parts[1] && !extractedDist) extractedDist = parts[1];
      if (!baseAddress && !city) baseAddress = parts[0] || "";
    } else if (rawLoc.includes("|")) {
      const parts = rawLoc.split("|").map((p) => p.trim());
      if (parts[1] && !extractedDist) extractedDist = parts[1];
      if (!baseAddress && !city) baseAddress = parts[0] || "";
    }
  }

  const resolvedDist = resolveDeterministicDistance(params.seedId || baseAddress || city || "provider", extractedDist);

  if (!baseAddress && !city) {
    if (explicitFull) {
      return {
        shortLocation: `${explicitFull} • ${resolvedDist}`,
        fullAddress: explicitFull,
        distanceBadge: resolvedDist,
      };
    }
    return {
      shortLocation: `Location not specified • ${resolvedDist}`,
      fullAddress: "Location not specified",
      distanceBadge: resolvedDist,
    };
  }

  // Build clean full address without duplicates
  const segments: string[] = [];
  if (baseAddress) segments.push(baseAddress);
  const lowerBase = baseAddress.toLowerCase();

  if (city && !lowerBase.includes(city.toLowerCase())) {
    segments.push(city);
  }
  if (state && !lowerBase.includes(state.toLowerCase())) {
    segments.push(state);
  }
  let fullAddr = segments.join(", ");
  if (pin && !lowerBase.includes(pin)) {
    fullAddr += ` - ${pin}`;
  }
  if (country && !lowerBase.includes(country.toLowerCase())) {
    fullAddr += `, ${country}`;
  }

  // Short location for trigger display
  const primaryCityOrArea = city || baseAddress.split(",")[0]?.trim() || "Location";
  let shortLoc = primaryCityOrArea;
  if (pin && !shortLoc.includes(pin)) {
    shortLoc += ` - ${pin}`;
  }
  if (resolvedDist) {
    shortLoc += ` • ${resolvedDist}`;
  }

  return {
    shortLocation: shortLoc,
    fullAddress: explicitFull || fullAddr,
    distanceBadge: resolvedDist,
  };
}

export const ServiceProvidersCard = memo(function ServiceProvidersCard({
  slug = "",
  bannerImage,
  avatarText,
  avatarImage,
  logoImage,
  logoText,
  name = "",
  tagline,
  description = "",
  rating,
  reviewsCount,
  categories,
  subcategories,
  isVerified = true,
  onBook,
  onViewProvider,
  onVisitProvider,
  href,
  actionLabel = "Visit Provider",
  provider_id,
  provider_name,
  provider_logo_url,
  provider_banner_url,
  provider_rating,
  shop_type,
  shopType,
  sellerType,
  seller_type,
  sellerRole,
  seller_role,
  businessType,
  business_type,
  seller,
  business,
  isHybrid,
  servicesList,
  listedServices,
  services,
  servicesCount,
  services_count,
  servicesTypes,
  services_types,
  distance,
  locationText,
  location_text,
  fullAddress,
  full_address,
  address,
  provider_address,
  city,
  provider_city,
  state,
  provider_state,
  country,
  provider_country,
  pin_code,
  provider_pin_code,
  postal_code,
}: ServiceProvidersCardProps) {
  const resolved_provider_id = provider_id || "";
  const resolvedSlug = slug || resolved_provider_id;
  const resolvedBannerImage = provider_banner_url || bannerImage?.trim() || fallbackBannerImage;
  const resolvedLogoImage = (provider_logo_url || avatarImage || logoImage || "").trim();

  // 1. Primary Title
  const resolvedName = provider_name || name || "Service Provider";

  // 2. Subtitle / Primary Taxonomy
  const resolvedSubtitle = subcategories?.[0] || categories?.[0] || tagline || description || "Service Provider";

  // 3. Top-Left Badge: Analyze seller information for SERVICE_SELLER vs HYBRID_SELLER
  const resolvedSellerTypeBadge = resolveSellerTypeBadge({
    shop_type,
    shopType,
    seller_type,
    sellerType,
    sellerRole,
    seller_role,
    businessType,
    business_type,
    seller,
    business,
    isHybrid,
  });

  // 4. Extract listed services count
  const rawServicesInput = (servicesList || listedServices || services || []) as Array<
    string | { service_id?: string; id?: string; service_name?: string; name?: string; service_price?: number; price?: number; categories?: string[] }
  >;

  const resolvedServicesCount = rawServicesInput.filter((item) =>
    typeof item === "string" ? Boolean(item.trim()) : Boolean(item?.service_name || item?.name)
  ).length;

  let servicesDisplayPrimary = "0 Services";
  if (resolvedServicesCount > 0) {
    servicesDisplayPrimary = `${resolvedServicesCount} ${resolvedServicesCount === 1 ? "Service" : "Services"}`;
  } else if (services_types !== undefined || servicesTypes !== undefined) {
    servicesDisplayPrimary = String(services_types ?? servicesTypes);
  } else if (services_count !== undefined || servicesCount !== undefined) {
    const cnt = Number(services_count ?? servicesCount);
    servicesDisplayPrimary =
      Number.isNaN(cnt) || cnt <= 0 ? "0 Services" : `${cnt} ${cnt === 1 ? "Service" : "Services"}`;
  } else if (categories && categories.length > 0) {
    servicesDisplayPrimary = `${categories.length} ${categories.length === 1 ? "Service" : "Services"}`;
  }

  // 5. Honest Stats formatters matching ShopCard sizing
  const rawRating = provider_rating ?? rating;
  const numericRating = typeof rawRating === "number" ? rawRating : Number.parseFloat(String(rawRating || 0));
  const resolvedRating = Number.isFinite(numericRating) && numericRating > 0 ? numericRating.toFixed(1) : "0.0";
  const rawReviews = reviewsCount;
  const numericReviews = typeof rawReviews === "number" ? rawReviews : Number.parseInt(String(rawReviews || 0), 10);
  const resolvedReviewsCount = Number.isFinite(numericReviews) && numericReviews > 0 ? formatReviewsCount(numericReviews) : "0 Reviews";

  // 6. Location resolution
  const { shortLocation: resolvedLocationLine } = buildResolvedLocation({
    fullAddress,
    full_address,
    provider_address,
    address,
    location_text,
    locationText,
    provider_city,
    city,
    provider_state,
    state,
    provider_country,
    country,
    provider_pin_code,
    pin_code,
    postal_code,
    distance,
    seedId: resolved_provider_id || resolvedSlug || resolvedName,
  });

  const providerHref = href ?? getProviderDetailHref(resolvedSlug);
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);

  const handlePrimaryAction = () => {
    onVisitProvider?.();
    onViewProvider?.();
    onBook?.();
    setIsNavigating(true);
    router.push(providerHref);
  };

  return (
    <CardWrapper surface="default" hoverEffect="lift" className="group relative min-w-[280px] sm:min-w-[300px]">
      {/* Top Banner Image & Seller Type Badge */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-2xl bg-slate-100">
        <EcomImage
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          src={resolvedBannerImage}
          alt={resolvedName}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1536px) 33vw, 25vw"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />

        <div className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg border border-white/60 bg-white/90 px-2.5 py-1 text-[10px] font-bold tracking-wide text-slate-900 shadow-xs backdrop-blur-md">
          <AppIcon name="user-tie" className="h-3.5 w-3.5 shrink-0 text-slate-800" aria-hidden="true" />
          <span>{resolvedSellerTypeBadge}</span>
        </div>
      </div>

      {/* Content Area matching ServicesCard height & padding */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        {/* Provider Identity Row */}
        <div className="relative z-10 flex min-h-[4rem] items-center gap-3">
          <div className="-mt-10 sm:-mt-11 relative shrink-0 self-start rounded-full p-[2.5px] bg-gradient-to-b from-white via-slate-200 to-slate-400 shadow-md ring-1 ring-white/80">
            <div className="relative h-14 w-14 sm:h-[60px] sm:w-[60px] overflow-hidden rounded-full bg-gradient-to-br from-[#1e2633] via-[#2a3545] to-[#141b24] flex items-center justify-center border border-slate-500/25">
              {resolvedLogoImage ? (
                <EcomImage
                  src={resolvedLogoImage}
                  alt={`${resolvedName} logo`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center rounded-full border border-white/25 text-lg font-extrabold tracking-tight text-slate-100">
                  {logoText || avatarText || resolvedName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1 flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-base font-bold tracking-tight text-slate-900 leading-snug">
                {resolvedName}
              </h3>
              {isVerified && (
                <span title="Verified Provider" aria-label="Verified Provider" className="shrink-0 text-sky-600 inline-flex items-center">
                  <AppIcon name="circle-check" className="h-4 w-4" aria-hidden="true" />
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs font-medium text-slate-500 leading-tight">
              {resolvedSubtitle}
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
            <AppIcon name="briefcase" className="h-3 w-3 text-slate-500" aria-hidden="true" />
            <span>{servicesDisplayPrimary}</span>
          </span>
        </div>

        {/* Location Line */}
        <div className="flex min-h-[1.5rem] items-center gap-1.5 text-xs font-medium text-slate-600">
          <AppIcon name="location-dot" className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate">{resolvedLocationLine}</span>
        </div>

        {/* Primary Action */}
        <div className="mt-auto pt-1.5">
          <button
            type="button"
            onClick={handlePrimaryAction}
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

ServiceProvidersCard.displayName = "ServiceProvidersCard";
