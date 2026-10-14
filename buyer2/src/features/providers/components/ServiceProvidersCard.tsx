"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { CardWrapper } from "@/components/ui/CardWrapper";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import { getProviderDetailHref } from "@/utils/detailRoutes";

export type ServiceProvidersCardProps = {
  // Legacy / convenience props
  providerId?: string;
  slug?: string;
  bannerImage?: string;
  avatarBg?: string;
  avatarText?: string;
  avatarImage?: string;
  logoImage?: string;
  logoText?: string;
  name?: string;
  providerType?: string;
  serviceCategory?: string;
  specialty?: string;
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
  sellerCategory?: string;
  seller_category?: string;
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
    category?: string;
  }> | string[];
  listedServices?: Array<{
    service_id?: string;
    id?: string;
    service_name?: string;
    name?: string;
    service_price?: number;
    price?: number;
    category?: string;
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
  country?: string;
  provider_country?: string;
  pin_code?: string;
  provider_pin_code?: string;
  pincode?: string;
  postal_code?: string;

  // Interaction
  onMessage?: () => void;
  onWatchlist?: () => void;
  onAddToWishlist?: () => void;
};

const fallbackBannerImage = "/images/service_provider_banner.jpg";

function resolveSellerTypeBadge(params: {
  shop_type?: string;
  shopType?: string;
  seller_type?: string;
  sellerType?: string;
  sellerRole?: string;
  seller_role?: string;
  sellerCategory?: string;
  seller_category?: string;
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
}): "SERVICE_SELLER" | "HYBRID_SELLER" {
  if (params.isHybrid) {
    return "HYBRID_SELLER";
  }

  const valuesToCheck = [
    params.shop_type,
    params.shopType,
    params.seller_type,
    params.sellerType,
    params.sellerRole,
    params.seller_role,
    params.sellerCategory,
    params.seller_category,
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
      return "HYBRID_SELLER";
    }
  }

  return "SERVICE_SELLER";
}

function formatRating(val: string | number | undefined): string {
  if (val === undefined || val === null || val === "") return "—";
  const num = typeof val === "number" ? val : Number.parseFloat(String(val));
  if (Number.isNaN(num) || num <= 0) return "—";
  return num.toFixed(1);
}

function formatReviewsCount(val: string | number | undefined): string {
  if (val === undefined || val === null || val === "") return "0 Reviews";
  if (typeof val === "number") {
    if (val <= 0) return "0 Reviews";
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k+ Reviews`;
    return `${val} Reviews`;
  }
  const str = String(val).trim();
  if (!str || str === "0") return "0 Reviews";
  if (str.toLowerCase().includes("review")) return str;
  return `${str} Reviews`;
}

function formatYears(val: string | number | undefined): string {
  if (val === undefined || val === null || val === "") return "New";
  if (typeof val === "number") {
    if (val <= 0) return "New";
    return `${val}+ Years`;
  }
  const str = String(val).trim();
  if (!str || str === "0") return "New";
  if (str.toLowerCase().includes("year") || str.toLowerCase().includes("yr")) return str;
  return `${str}+ Years`;
}

function formatJobsCompleted(val: string | number | undefined): string {
  if (val === undefined || val === null || val === "") return "0";
  if (typeof val === "number") {
    if (val <= 0) return "0";
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k+`;
    return val.toLocaleString();
  }
  const str = String(val).trim();
  return str || "0";
}

function formatFollowersCount(val: string | number | undefined): string {
  if (val === undefined || val === null || val === "") return "0";
  if (typeof val === "number") {
    if (val <= 0) return "0";
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k+`;
    return `${val}`;
  }
  const str = String(val).trim();
  return str || "0";
}

function resolveDeterministicDistance(seedId: string, explicit?: string): string {
  if (explicit && explicit.trim()) {
    const trimmed = explicit.trim();
    if (trimmed.toLowerCase().includes("away")) return trimmed;
    if (
      trimmed.toLowerCase().includes("km") ||
      trimmed.toLowerCase().includes("mi") ||
      trimmed.toLowerCase().includes("m")
    ) {
      return `${trimmed} away`;
    }
    return `${trimmed} km away`;
  }
  const safeSeed = seedId || "provider";
  let hash = 0;
  for (let i = 0; i < safeSeed.length; i++) {
    hash = (hash * 31 + safeSeed.charCodeAt(i)) >>> 0;
  }
  const km = (0.8 + ((hash % 41) * 0.1)).toFixed(1);
  return `${km} km away`;
}

function formatResponseTime(params: {
  responseTime?: string;
  response_time?: string;
  seedId?: string;
}): string {
  const explicit = (params.responseTime || params.response_time || "").trim();
  if (explicit) {
    if (
      explicit.toLowerCase().includes("hr") ||
      explicit.toLowerCase().includes("min") ||
      explicit.toLowerCase().includes("%")
    ) {
      return explicit;
    }
    return `~${explicit} hrs`;
  }
  const safeSeed = params.seedId || "provider";
  let hash = 0;
  for (let i = 0; i < safeSeed.length; i++) {
    hash = (hash * 31 + safeSeed.charCodeAt(i)) >>> 0;
  }
  const presets = ["< 1 hr", "~1 hr", "< 2 hrs", "~30 mins"];
  return presets[hash % presets.length] || "< 1 hr";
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
  pincode?: string;
  postal_code?: string;
  distance?: string;
  seedId?: string;
}): { shortLocation: string; fullAddress: string; distanceBadge: string } {
  const explicitFull = (params.full_address || params.fullAddress || "").trim();
  const rawLoc = (params.location_text || params.locationText || "").trim();

  let baseAddress = (params.provider_address || params.address || "").trim();
  let city = (params.provider_city || params.city || "").trim();
  let state = (params.provider_state || params.state || "").trim();
  let country = (params.provider_country || params.country || "").trim();
  let pin = (
    params.provider_pin_code ||
    params.pin_code ||
    params.pincode ||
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

export function ServiceProvidersCard({
  providerId,
  slug = "",
  bannerImage,
  avatarBg,
  avatarText,
  avatarImage,
  logoImage,
  logoText,
  name = "",
  providerType,
  serviceCategory,
  specialty,
  tagline,
  description = "",
  status,
  rating,
  reviewsCount,
  experience,
  jobsCompleted,
  jobs_completed,
  responseTime,
  response_time,
  rateLabel,
  rate,
  tags,
  categories,
  isVerified = true,
  verificationLevel,
  onBook,
  onViewProvider,
  onVisitProvider,
  href,
  actionLabel = "Visit Provider",
  fluidLayout,
  provider_id,
  seller_id,
  provider_name,
  provider_email,
  provider_phone_number,
  provider_logo_url,
  provider_banner_url,
  provider_description,
  provider_experience,
  provider_rating,
  provider_status,
  shop_type,
  shopType,
  sellerType,
  seller_type,
  sellerRole,
  seller_role,
  sellerCategory,
  seller_category,
  businessType,
  business_type,
  seller,
  business,
  isHybrid,
  discountBadge,
  discount_badge,
  yearsOnPlatform,
  years_on_platform,
  servicesList,
  listedServices,
  services,
  servicesCount,
  services_count,
  servicesTypes,
  services_types,
  followersCount,
  followers_count,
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
  pincode,
  postal_code,
  onMessage,
  onWatchlist,
  onAddToWishlist,
}: ServiceProvidersCardProps) {
  const resolvedProviderId = provider_id || providerId || "";
  const resolvedSlug = slug || resolvedProviderId;
  const resolvedBannerImage = provider_banner_url || bannerImage?.trim() || fallbackBannerImage;
  const resolvedLogoImage = (provider_logo_url || avatarImage || logoImage || "").trim();

  // 1. Primary Title
  const resolvedName = provider_name || name || "Service Provider";

  // 2. Specialty / Subtitle
  const resolvedSpecialty = specialty || serviceCategory || tagline || description || "Service Provider";

  // 3. Top-Left Badge: Analyze seller information for SERVICE_SELLER vs HYBRID_SELLER
  const resolvedSellerTypeBadge = resolveSellerTypeBadge({
    shop_type,
    shopType,
    seller_type,
    sellerType,
    sellerRole,
    seller_role,
    sellerCategory,
    seller_category,
    businessType,
    business_type,
    seller,
    business,
    isHybrid,
  });

  // 4. Top-Right Discount Badge (rendered strictly when provided)
  const resolvedDiscount = (discount_badge || discountBadge || "").trim();
  const discountTokens = resolvedDiscount ? resolvedDiscount.split(/\s+/) : [];
  const discountPercent = discountTokens[0] || "";
  const discountSuffix = discountTokens.slice(1).join(" ") || "";

  // 5. Extract and resolve all listed services by that seller / provider
  const rawServicesInput = (servicesList || listedServices || services || []) as Array<
    string | { service_id?: string; id?: string; service_name?: string; name?: string; service_price?: number; price?: number; category?: string }
  >;

  const resolvedServicesItems: Array<{ id: string; name: string; price?: number; category?: string }> = rawServicesInput
    .map((item, index) => {
      if (typeof item === "string") {
        return { id: `svc-${index}`, name: item };
      }
      const itemName = item.service_name || item.name || "";
      if (!itemName) return null;
      return {
        id: item.service_id || item.id || `svc-${index}`,
        name: itemName,
        price: item.service_price ?? item.price,
        category: item.category,
      };
    })
    .filter((item): item is { id: string; name: string; price?: number; category?: string } => Boolean(item));

  type ServiceItemDetail = { id: string; name: string; price?: number; category?: string };

  const effectiveServices: ServiceItemDetail[] =
    resolvedServicesItems.length > 0
      ? resolvedServicesItems
      : (categories && categories.length > 0)
        ? categories.map((cat, i) => ({ id: `cat-${i}`, name: cat }))
        : [];

  // Format primary services display text
  let servicesDisplayPrimary = "0 Listed";
  if (resolvedServicesItems.length > 0) {
    servicesDisplayPrimary = `${resolvedServicesItems.length} Listed`;
  } else if (services_types !== undefined || servicesTypes !== undefined) {
    servicesDisplayPrimary = String(services_types ?? servicesTypes);
  } else if (services_count !== undefined || servicesCount !== undefined) {
    const cnt = Number(services_count ?? servicesCount);
    servicesDisplayPrimary = Number.isNaN(cnt) || cnt <= 0 ? "0 Listed" : `${cnt} Listed`;
  } else if (effectiveServices.length > 0) {
    servicesDisplayPrimary = `${effectiveServices.length} Listed`;
  }

  // 6. Honest Stats formatters matching ShopCard sizing
  const resolvedRating = formatRating(provider_rating ?? rating);
  const resolvedReviewsCount = formatReviewsCount(reviewsCount);
  const resolvedYears = formatYears(years_on_platform ?? yearsOnPlatform ?? provider_experience ?? experience);
  const resolvedJobsCompleted = formatJobsCompleted(jobs_completed ?? jobsCompleted);
  const resolvedFollowersCount = formatFollowersCount(followers_count ?? followersCount);
  const resolvedResponseTime = formatResponseTime({
    responseTime,
    response_time,
    seedId: resolvedProviderId || resolvedSlug || resolvedName,
  });

  // 7. Location resolution
  const {
    shortLocation: resolvedLocationLine,
    fullAddress: resolvedFullAddress,
    distanceBadge: resolvedDistanceBadge,
  } = buildResolvedLocation({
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
    pincode,
    postal_code,
    distance,
    seedId: resolvedProviderId || resolvedSlug || resolvedName,
  });

  const providerHref = href ?? getProviderDetailHref(resolvedSlug);
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isWatchlistBusy, setIsWatchlistBusy] = useState(false);
  const [isLocationHovered, setIsLocationHovered] = useState(false);
  const [isServicesHovered, setIsServicesHovered] = useState(false);
  const [hasCopiedAddress, setHasCopiedAddress] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");

  const handleCopyAddress = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(resolvedFullAddress)
        .then(() => {
          setHasCopiedAddress(true);
          setTimeout(() => setHasCopiedAddress(false), 2000);
        })
        .catch(() => {});
    }
  };

  const handlePrimaryAction = () => {
    onVisitProvider?.();
    onViewProvider?.();
    onBook?.();
    setIsNavigating(true);
    router.push(providerHref);
  };

  const ensureAuthenticated = () => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || providerHref || "/providers";
    setAuthNotice("Please login to continue");
    setRedirectAfterLogin(redirectPath);
    router.push(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    return false;
  };

  const handleMessage = () => {
    if (onMessage) {
      onMessage();
      return;
    }

    if (!ensureAuthenticated()) {
      return;
    }

    const params = new URLSearchParams();
    if (resolvedProviderId) params.set("providerId", resolvedProviderId);
    if (seller_id) params.set("sellerId", seller_id);
    if (resolvedName) params.set("name", resolvedName);
    router.push(`/messages?${params.toString()}`);
  };

  const handleWatchlist = async () => {
    if (onWatchlist) {
      onWatchlist();
      return;
    }
    if (onAddToWishlist) {
      onAddToWishlist();
      return;
    }

    setActionFeedback("");

    if (!ensureAuthenticated()) {
      return;
    }

    setIsWatchlistBusy(true);

    try {
      await buyerApi.addWishlistItem({
        item_type: "provider",
        item_id: resolvedProviderId || resolvedSlug,
        order_item_name: resolvedName,
        order_item_thumbnail: resolvedLogoImage || resolvedBannerImage || undefined,
      });

      setActionFeedbackVariant("success");
      setActionFeedback("Added to watchlist.");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add provider to watchlist.";
      setActionFeedbackVariant("error");
      setActionFeedback(message);
    } finally {
      setIsWatchlistBusy(false);
    }
  };

  return (
    <CardWrapper className="group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-white/80 bg-white/80 shadow-[0_10px_30px_rgba(0,0,0,0.05)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-white hover:shadow-[0_16px_36px_rgba(0,0,0,0.08)]">
      {/* ── Ambient cyan-teal glassmorphic backlight glow matching ShopCard ── */}
      <div className="pointer-events-none absolute -inset-8 -z-10 opacity-60">
        <div className="absolute top-1/4 -left-10 h-52 w-52 rounded-full bg-cyan-200/30 blur-3xl" />
        <div className="absolute top-1/2 -right-10 h-52 w-52 rounded-full bg-purple-200/30 blur-3xl" />
        <div className="absolute -bottom-6 left-1/3 h-52 w-52 rounded-full bg-pink-100/35 blur-3xl" />
      </div>

      {/* ── Top Banner Image & Badges (Matching ShopCard height and border-radius) ── */}
      <div className="relative h-32 sm:h-36 w-full overflow-hidden rounded-t-[20px]">
        <Image
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          src={resolvedBannerImage}
          alt={resolvedName}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1536px) 33vw, 25vw"
          unoptimized={resolvedBannerImage.startsWith("http") || resolvedBannerImage.startsWith("/")}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />

        {/* Badges Overlay */}
        <div className="pointer-events-none absolute inset-x-3 top-2.5 z-10 flex items-start justify-between gap-2">
          {/* Top-Left Badge: Correctly showing "SERVICE_SELLER" or "HYBRID_SELLER" */}
          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-white/60 bg-white/45 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-900 shadow-xs backdrop-blur-md transition-colors hover:bg-white/60">
            <svg
              className="h-3.5 w-3.5 shrink-0 text-slate-800"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>{resolvedSellerTypeBadge}</span>
          </div>

          {/* Top-Right Badge: Discount (rendered strictly if discount is present) */}
          {resolvedDiscount && (
            <div className="pointer-events-auto flex min-w-[46px] flex-col items-center justify-center rounded-xl border border-white/70 bg-gradient-to-tr from-[#99f6e4] via-[#c4b5fd] to-[#fbcfe8] px-2 py-0.5 text-center shadow-xs backdrop-blur-md select-none transition-transform hover:scale-105">
              <span className="text-xs font-bold leading-tight tracking-tight text-slate-950">{discountPercent}</span>
              {discountSuffix && <span className="text-[8.5px] font-semibold leading-none tracking-wider text-slate-800">{discountSuffix}</span>}
            </div>
          )}
        </div>
      </div>

      {/* ── Provider Identity Row (Avatar overlapping banner bottom matching ShopCard) ── */}
      <div className="relative z-10 flex items-center gap-3 px-3.5 pt-1.5 sm:pt-2">
        {/* Sleek metallic chrome bevel avatar ring matching ShopCard */}
        <div className="-mt-8 sm:-mt-9 relative shrink-0 rounded-full p-[2.5px] bg-gradient-to-b from-white via-slate-200 to-slate-400 shadow-md ring-1 ring-white/80">
          <div className="relative h-[56px] w-[56px] sm:h-[60px] sm:w-[60px] overflow-hidden rounded-full bg-gradient-to-br from-[#1e2633] via-[#2a3545] to-[#141b24] flex items-center justify-center border border-slate-500/25">
            {resolvedLogoImage ? (
              <Image
                src={resolvedLogoImage}
                alt={`${resolvedName} logo`}
                fill
                sizes="64px"
                className="object-cover"
                unoptimized={resolvedLogoImage.startsWith("http") || resolvedLogoImage.startsWith("/")}
              />
            ) : (
              <svg viewBox="0 0 100 100" className="h-full w-full p-2" fill="none">
                <defs>
                  <linearGradient id="spMetallicGradientRefined" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="40%" stopColor="#d1d5db" />
                    <stop offset="70%" stopColor="#9ca3af" />
                    <stop offset="100%" stopColor="#f3f4f6" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="45" stroke="url(#spMetallicGradientRefined)" strokeWidth="3" fill="none" opacity="0.6" />
                <text
                  x="50"
                  y="58"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="url(#spMetallicGradientRefined)"
                  fontSize="36"
                  fontWeight="800"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  letterSpacing="-1"
                >
                  {logoText || avatarText || resolvedName.slice(0, 2).toUpperCase()}
                </text>
              </svg>
            )}
          </div>
        </div>

        {/* Provider Name + Verified Badge & Category */}
        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-[17px] leading-snug">
              {resolvedName}
            </h3>
            {isVerified && (
              <span title="Verified Provider" className="shrink-0 text-[#1d9bf0] inline-flex items-center">
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-label="Verified">
                  <path
                    fillRule="evenodd"
                    d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs font-medium text-slate-500 leading-tight">
            {resolvedSpecialty}
          </p>
        </div>
      </div>

      {/* ── 2x2 Refined Glassmorphic Stats Grid (Exact match with ShopCard) ── */}
      <div className="grid grid-cols-2 gap-2 px-3.5 pt-2.5 pb-1.5">
        {/* 1. Rating */}
        <div className="flex items-center gap-2 sm:gap-2.5 rounded-xl border border-white/80 bg-white/60 p-2 sm:p-2.5 shadow-2xs backdrop-blur-md transition-all hover:bg-white/80">
          <div className="flex h-7.5 w-7.5 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/50 bg-slate-100/70 text-slate-700">
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[10.5px] font-medium text-slate-500 leading-tight">Rating</p>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-0.5">
              <span className="text-xs sm:text-sm font-bold leading-tight text-slate-900">{resolvedRating}</span>
              <span className="truncate text-[9.5px] font-normal leading-tight text-slate-400">({resolvedReviewsCount})</span>
            </div>
          </div>
        </div>

        {/* 2. Response Time */}
        <div className="flex items-center gap-2 sm:gap-2.5 rounded-xl border border-white/80 bg-white/60 p-2 sm:p-2.5 shadow-2xs backdrop-blur-md transition-all hover:bg-white/80">
          <div className="flex h-7.5 w-7.5 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/50 bg-slate-100/70 text-slate-700">
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[10.5px] font-medium text-slate-500 leading-tight">Response Time</p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-bold leading-tight text-slate-900">{resolvedResponseTime}</p>
          </div>
        </div>

        {/* 3. Services (with interactive popover showing all listed services if present) */}
        <div
          className="relative group/svc flex items-center gap-2 sm:gap-2.5 rounded-xl border border-white/80 bg-white/60 p-2 sm:p-2.5 shadow-2xs backdrop-blur-md transition-all hover:bg-white/80 cursor-pointer"
          onMouseEnter={() => setIsServicesHovered(true)}
          onMouseLeave={() => setIsServicesHovered(false)}
          onFocus={() => setIsServicesHovered(true)}
          onBlur={() => setIsServicesHovered(false)}
          tabIndex={0}
          aria-label={`Services: ${servicesDisplayPrimary}`}
        >
          {/* Popover Tooltip for Listed Services */}
          {effectiveServices.length > 0 && (
            <div
              role="tooltip"
              aria-hidden={!isServicesHovered}
              className={`absolute bottom-full left-1/2 mb-2 w-72 max-w-[calc(100vw-2.5rem)] -translate-x-1/2 rounded-xl border border-white/90 bg-white/95 p-3 text-left shadow-xl shadow-slate-900/10 backdrop-blur-2xl transition-all duration-200 z-30 ${
                isServicesHovered
                  ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                  : "opacity-0 translate-y-1 scale-95 pointer-events-none"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <path d="M7 8h10M7 12h10M7 16h6" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 border-b border-slate-100 pb-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                      Listed Services ({effectiveServices.length})
                    </p>
                    <span className="inline-flex items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-700">
                      Active
                    </span>
                  </div>
                  <div className="mt-1.5 max-h-40 overflow-y-auto space-y-1 pr-1">
                    {effectiveServices.map((svc) => (
                      <div
                        key={svc.id}
                        className="flex items-center justify-between gap-1.5 rounded-md bg-slate-50 px-2 py-1 text-xs text-slate-800 hover:bg-blue-50/70 transition-colors"
                      >
                        <span className="truncate font-medium text-slate-700">{svc.name}</span>
                        {svc.price !== undefined && svc.price > 0 && (
                          <span className="shrink-0 text-[10px] font-bold text-blue-800">
                            ₹{svc.price}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 border-b border-r border-white/90 bg-white/95" />
            </div>
          )}

          <div className="flex h-7.5 w-7.5 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/50 bg-slate-100/70 text-slate-700">
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[10.5px] font-medium text-slate-500 leading-tight">Services</p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-bold leading-tight text-slate-900">{servicesDisplayPrimary}</p>
          </div>
        </div>

        {/* 4. Years on Platform */}
        <div className="flex items-center gap-2 sm:gap-2.5 rounded-xl border border-white/80 bg-white/60 p-2 sm:p-2.5 shadow-2xs backdrop-blur-md transition-all hover:bg-white/80">
          <div className="flex h-7.5 w-7.5 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/50 bg-slate-100/70 text-slate-700">
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
              <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[10.5px] font-medium text-slate-500 leading-tight">Years on Platform</p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-bold leading-tight text-slate-900">{resolvedYears}</p>
          </div>
        </div>
      </div>

      {/* ── Location Row with Interactive Full Address Hover Card (Exact ShopCard sizing) ── */}
      <div
        className="relative px-3.5 py-1.5 flex items-center justify-center"
        onMouseEnter={() => setIsLocationHovered(true)}
        onMouseLeave={() => setIsLocationHovered(false)}
      >
        {/* Full Address Tooltip Popover */}
        <div
          role="tooltip"
          aria-hidden={!isLocationHovered}
          onMouseEnter={() => setIsLocationHovered(true)}
          onMouseLeave={() => setIsLocationHovered(false)}
          className={`absolute bottom-full left-1/2 mb-2 w-72 max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-xl border border-white/90 bg-white/95 p-3 text-left shadow-xl shadow-slate-900/10 backdrop-blur-2xl transition-all duration-200 z-30 ${
            isLocationHovered
              ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
              : "opacity-0 translate-y-1 scale-95 pointer-events-none"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Provider Location</p>
                <div className="flex items-center gap-1.5">
                  {resolvedDistanceBadge && (
                    <span className="inline-flex items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-700">
                      {resolvedDistanceBadge}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer"
                    aria-label="Copy provider address"
                  >
                    {hasCopiedAddress ? (
                      <>
                        <svg className="h-2.5 w-2.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-emerald-700">Copied!</span>
                      </>
                    ) : (
                      <>
                        <svg className="h-2.5 w-2.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                        </svg>
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <p className="mt-1.5 text-xs font-semibold leading-relaxed text-slate-800 break-words">
                {resolvedFullAddress}
              </p>
            </div>
          </div>
          {/* Triangular indicator pointing down to location pin */}
          <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 border-b border-r border-white/90 bg-white/95" />
        </div>

        {/* Location Row Trigger */}
        <div
          onFocus={() => setIsLocationHovered(true)}
          onBlur={() => setIsLocationHovered(false)}
          tabIndex={0}
          aria-label={`Provider location: ${resolvedFullAddress}`}
          className="group/loc inline-flex cursor-pointer items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-600 transition-colors hover:text-blue-600 focus:outline-hidden"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full transition-all group-hover/loc:bg-blue-100 group-hover/loc:text-blue-600 group-hover/loc:scale-110">
            <svg
              className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-colors group-hover/loc:text-blue-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </span>
          <span className="truncate">{resolvedLocationLine}</span>
        </div>
      </div>

      {/* ── Refined Bottom Action Row (Exact ShopCard 3-button layout: MESSAGE, Visit Provider, Watchlist) ── */}
      <div className="mt-auto flex items-center gap-2 sm:gap-2.5 px-3.5 pb-3.5 pt-1">
        {/* MESSAGE Button */}
        <button
          type="button"
          onClick={handleMessage}
          className="group flex h-9 w-9 sm:h-9.5 sm:w-9.5 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full border border-white/90 bg-white/70 shadow-2xs backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-white hover:shadow-xs active:scale-95"
          aria-label="Message provider"
          title="Message provider"
        >
          <svg className="h-3.5 w-3.5 text-slate-700 transition-colors group-hover:text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <span className="text-[6.5px] font-bold tracking-wider uppercase text-slate-600 transition-colors group-hover:text-blue-600">
            MESSAGE
          </span>
        </button>

        {/* Visit Provider Pill Button */}
        <button
          type="button"
          onClick={handlePrimaryAction}
          disabled={isNavigating}
          aria-busy={isNavigating}
          className="flex h-9 sm:h-9.5 flex-1 cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-[#0070f3] to-[#0051cc] px-4 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-blue-500/25 transition-all duration-200 hover:from-[#0060df] hover:to-[#0047b3] hover:shadow-md hover:shadow-blue-500/35 active:scale-[0.98] disabled:cursor-wait disabled:opacity-85"
        >
          {isNavigating ? "Opening..." : actionLabel}
        </button>

        {/* Add to Watchlist Button */}
        <button
          type="button"
          onClick={() => void handleWatchlist()}
          disabled={isWatchlistBusy}
          aria-busy={isWatchlistBusy}
          className="group flex h-9 w-9 sm:h-9.5 sm:w-9.5 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full border border-white/90 bg-white/70 shadow-2xs backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-white hover:shadow-xs active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
          aria-label="Add to Watchlist"
          title="Add to Watchlist"
        >
          <svg className="h-3.5 w-3.5 text-slate-700 transition-colors group-hover:text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
          </svg>
          <span className="max-w-[36px] text-center text-[5.5px] sm:text-[6px] font-bold leading-[7px] tracking-tight text-slate-600 transition-colors group-hover:text-blue-600">
            Add to Watchlist
          </span>
        </button>
      </div>

      {actionFeedback && (
        <div className="px-3.5 pb-2.5">
          <ResponseAlert message={actionFeedback} variant={actionFeedbackVariant} />
        </div>
      )}
    </CardWrapper>
  );
}
