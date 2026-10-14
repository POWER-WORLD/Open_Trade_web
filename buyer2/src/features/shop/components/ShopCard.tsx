"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { CardWrapper } from "@/components/ui/CardWrapper";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import { getShopDetailHref } from "@/utils/detailRoutes";

export type ShopCardProps = {
  shopId?: string;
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
  spaceName?: string;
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
  pincode?: string;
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
  sellerCategory?: string;
  seller_category?: string;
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

const fallbackBannerImage = "/images/artisan_shop_banner.jpg";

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
  const safeSeed = seedId || "shop";
  let hash = 0;
  for (let i = 0; i < safeSeed.length; i++) {
    hash = (hash * 31 + safeSeed.charCodeAt(i)) >>> 0;
  }
  const km = (0.8 + ((hash % 41) * 0.1)).toFixed(1);
  return `${km} km away`;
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

function formatProductsCount(val: string | number | undefined): string {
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

function buildResolvedFullAddress(params: {
  fullAddress?: string;
  full_address?: string;
  shop_address?: string;
  location_text?: string;
  locationText?: string;
  city?: string;
  village?: string;
  shop_city?: string;
  shop_village?: string;
  shop_state?: string;
  shop_country?: string;
  pin_code?: string;
  shop_pin_code?: string;
  pincode?: string;
  postal_code?: string;
}): string {
  const explicit = (params.full_address || params.fullAddress || "").trim();
  if (explicit) return explicit;

  let base = (params.shop_address || "").trim();
  if (!base) {
    const rawLoc = (params.location_text || params.locationText || "").trim();
    if (rawLoc && rawLoc.includes(",")) {
      base = rawLoc.split("|")[0]?.trim() || "";
    }
  }

  const cityOrVillage = (
    params.shop_village ||
    params.village ||
    params.shop_city ||
    params.city ||
    ""
  ).trim();

  const state = (params.shop_state || "").trim();
  const pin = (
    params.shop_pin_code ||
    params.pin_code ||
    params.pincode ||
    params.postal_code ||
    ""
  ).trim();
  const country = (params.shop_country || "").trim();

  if (!base) {
    if (cityOrVillage) {
      const parts: string[] = [cityOrVillage];
      if (state && !parts.some((p) => p.toLowerCase().includes(state.toLowerCase()))) {
        parts.push(state);
      }
      let line = parts.join(", ");
      if (pin) line += ` - ${pin}`;
      if (country && !line.toLowerCase().includes(country.toLowerCase())) {
        line += `, ${country}`;
      }
      return line;
    }
    return "Location not specified";
  }

  // Clean and deduplicate against base address
  const lowerBase = base.toLowerCase();
  const segments: string[] = [base];

  if (cityOrVillage && !lowerBase.includes(cityOrVillage.toLowerCase())) {
    segments.push(cityOrVillage);
  }

  if (state && !lowerBase.includes(state.toLowerCase())) {
    segments.push(state);
  }

  let result = segments.join(", ");

  if (pin && !lowerBase.includes(pin)) {
    result += ` - ${pin}`;
  }

  if (country && !lowerBase.includes(country.toLowerCase())) {
    result += `, ${country}`;
  }

  return result;
}

export function ShopCard({
  shopId,
  slug = "",
  bannerImage,
  logoImage,
  logoBg,
  logoText = "",
  name = "",
  description = "",
  tagline,
  status,
  rating,
  reviewsCount,
  productsCount,
  followersCount,
  tags,
  isVerified,
  verificationLevel,
  onVisitShop,
  href,
  actionLabel = "Visit Shop",
  fluidLayout,
  shop_id,
  seller_id,
  shop_name,
  space_name,
  spaceName,
  shop_slug,
  shop_logo_url,
  shop_banner_url,
  shop_description,
  shop_status,
  shop_address,
  shop_city,
  shop_state,
  shop_country,
  shop_village,
  village,
  city,
  shop_pin_code,
  pin_code,
  pincode,
  postal_code,
  distance,
  fullAddress,
  full_address,
  sellerType,
  seller_type,
  sellerName,
  seller_name,
  seller_full_name,
  sellerCategory,
  seller_category,
  shopType,
  shop_type,
  discountBadge,
  discount_badge,
  yearsOnPlatform,
  years_on_platform,
  locationText,
  location_text,
  onMessage,
  onWatchlist,
}: ShopCardProps) {
  const resolvedShopId = shop_id || shopId || "";
  const resolvedSlug = shop_slug || slug || resolvedShopId;
  const resolvedBannerImage = shop_banner_url || bannerImage?.trim() || fallbackBannerImage;
  const resolvedLogoImage = (shop_logo_url || logoImage || "").trim();

  // 1. Primary Title: Shop or Space Name (placed on the prominent card position)
  const resolvedShopOrSpaceName =
    shop_name ||
    space_name ||
    spaceName ||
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
    : (tagline || description || "Verified Store");

  // 4. Seller Type on the top-left badge
  const rawSellerType = (
    seller_type ||
    sellerType ||
    shop_type ||
    shopType ||
    seller_category ||
    sellerCategory ||
    ""
  ).trim();
  const normalizedType = rawSellerType.toLowerCase();
  const resolvedSellerTypeBadge = normalizedType.includes("hybrid")
    ? "HYBRID_SELLER"
    : (normalizedType.includes("service") ? "SERVICE_SELLER" : (rawSellerType ? rawSellerType.toUpperCase().replace(/[-\s]+/g, "_") : "GOODS_SELLER"));

  // 5. Discount badge (only rendered when an actual discount is specified)
  const resolvedDiscount = (discount_badge || discountBadge || "").trim();
  const discountTokens = resolvedDiscount ? resolvedDiscount.split(/\s+/) : [];
  const discountPercent = discountTokens[0] || "";
  const discountSuffix = discountTokens.slice(1).join(" ") || "";

  // 6. Years on platform
  const resolvedYears = formatYears(years_on_platform ?? yearsOnPlatform);

  // 7. Stats formatting (honest real counts, no fake defaults)
  const resolvedRating = formatRating(rating);
  const resolvedReviewsCount = formatReviewsCount(reviewsCount);
  const resolvedProductsCount = formatProductsCount(productsCount);
  const resolvedFollowersCount = formatFollowersCount(followersCount);

  // 8. Location: city or village with pincode and distance
  const resolvedCityOrVillage =
    shop_village ||
    village ||
    shop_city ||
    city ||
    "";

  const resolvedPinCode =
    shop_pin_code ||
    pin_code ||
    pincode ||
    postal_code ||
    "";

  const resolvedDistance = resolveDeterministicDistance(
    resolvedShopId || resolvedSlug || resolvedShopOrSpaceName,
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

  // 9. Full complete address (revealed when hovering the location pin icon, deduplicated)
  const resolvedFullAddress = buildResolvedFullAddress({
    fullAddress,
    full_address,
    shop_address,
    location_text,
    locationText,
    shop_city,
    city,
    shop_village,
    village,
    shop_state,
    shop_country,
    shop_pin_code,
    pin_code,
    pincode,
    postal_code,
  });

  const shopHref = href ?? getShopDetailHref(resolvedSlug);
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isWatchlistBusy, setIsWatchlistBusy] = useState(false);
  const [isLocationHovered, setIsLocationHovered] = useState(false);
  const [hasCopiedAddress, setHasCopiedAddress] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");

  const handleCopyAddress = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(resolvedFullAddress).then(() => {
        setHasCopiedAddress(true);
        setTimeout(() => setHasCopiedAddress(false), 2000);
      }).catch(() => {});
    }
  };

  const handleVisitShop = () => {
    onVisitShop?.();
    setIsNavigating(true);
    router.push(shopHref);
  };

  const ensureAuthenticated = () => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || shopHref || "/shops";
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
    if (resolvedShopId) params.set("shopId", resolvedShopId);
    if (seller_id) params.set("sellerId", seller_id);
    if (resolvedSellerName) params.set("name", resolvedSellerName);
    router.push(`/messages?${params.toString()}`);
  };

  const handleWatchlist = async () => {
    if (onWatchlist) {
      onWatchlist();
      return;
    }

    setActionFeedback("");

    if (!ensureAuthenticated()) {
      return;
    }

    setIsWatchlistBusy(true);

    try {
      await buyerApi.addWishlistItem({
        item_type: "shop",
        item_id: resolvedShopId || resolvedSlug,
        order_item_name: resolvedShopOrSpaceName,
        order_item_thumbnail: resolvedLogoImage || resolvedBannerImage || undefined,
      });

      setActionFeedbackVariant("success");
      setActionFeedback("Added to watchlist.");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add shop to watchlist.";
      setActionFeedbackVariant("error");
      setActionFeedback(message);
    } finally {
      setIsWatchlistBusy(false);
    }
  };

  return (
    <CardWrapper className="group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[22px] border border-white/80 bg-white/80 shadow-[0_10px_30px_rgba(0,0,0,0.05)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-white hover:shadow-[0_16px_36px_rgba(0,0,0,0.08)]">
      {/* ── Ambient iridescent glassmorphic glow backlight ── */}
      <div className="pointer-events-none absolute -inset-8 -z-10 opacity-60">
        <div className="absolute top-1/4 -left-10 h-52 w-52 rounded-full bg-cyan-200/30 blur-3xl" />
        <div className="absolute top-1/2 -right-10 h-52 w-52 rounded-full bg-purple-200/30 blur-3xl" />
        <div className="absolute -bottom-6 left-1/3 h-52 w-52 rounded-full bg-pink-100/35 blur-3xl" />
      </div>

      {/* ── Top Banner Image & Badges (Refined reduced height) ── */}
      <div className="relative h-32 sm:h-36 w-full overflow-hidden rounded-t-[20px]">
        <Image
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          src={resolvedBannerImage}
          alt={resolvedShopOrSpaceName}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1536px) 33vw, 25vw"
          unoptimized={resolvedBannerImage.startsWith("http") || resolvedBannerImage.startsWith("/")}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />

        {/* Badges Overlay */}
        <div className="pointer-events-none absolute inset-x-3 top-2.5 z-10 flex items-start justify-between gap-2">
          {/* Top-Left Badge: Seller Type (INDIVIDUAL SELLER) */}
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

          {/* Top-Right Badge: Discount */}
          {resolvedDiscount && (
            <div className="pointer-events-auto flex min-w-[46px] flex-col items-center justify-center rounded-xl border border-white/70 bg-gradient-to-tr from-[#99f6e4] via-[#c4b5fd] to-[#fbcfe8] px-2 py-0.5 text-center shadow-xs backdrop-blur-md select-none transition-transform hover:scale-105">
              <span className="text-xs font-bold leading-tight tracking-tight text-slate-950">{discountPercent}</span>
              {discountSuffix && <span className="text-[8.5px] font-semibold leading-none tracking-wider text-slate-800">{discountSuffix}</span>}
            </div>
          )}
        </div>
      </div>

      {/* ── Shop / Space Identity Row (Shop name strictly inside clean card body, avatar overlapping banner) ── */}
      <div className="relative z-10 flex items-center gap-3 px-3.5 pt-1.5 sm:pt-2">
        {/* Sleek metallic chrome bevel avatar ring (overlapping banner bottom) */}
        <div className="-mt-8 sm:-mt-9 relative shrink-0 rounded-full p-[2.5px] bg-gradient-to-b from-white via-slate-200 to-slate-400 shadow-md ring-1 ring-white/80">
          <div className="relative h-[56px] w-[56px] sm:h-[60px] sm:w-[60px] overflow-hidden rounded-full bg-gradient-to-br from-[#1e2633] via-[#2a3545] to-[#141b24] flex items-center justify-center border border-slate-500/25">
            {resolvedLogoImage ? (
              <Image
                src={resolvedLogoImage}
                alt={`${resolvedShopOrSpaceName} logo`}
                fill
                sizes="64px"
                className="object-cover"
                unoptimized={resolvedLogoImage.startsWith("http") || resolvedLogoImage.startsWith("/")}
              />
            ) : (
              <svg viewBox="0 0 100 100" className="h-full w-full p-2" fill="none">
                <defs>
                  <linearGradient id="pkMetallicGradientRefined" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="40%" stopColor="#d1d5db" />
                    <stop offset="70%" stopColor="#9ca3af" />
                    <stop offset="100%" stopColor="#f3f4f6" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="45" stroke="url(#pkMetallicGradientRefined)" strokeWidth="3" fill="none" opacity="0.6" />
                <text
                  x="50"
                  y="58"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="url(#pkMetallicGradientRefined)"
                  fontSize="36"
                  fontWeight="800"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  letterSpacing="-1"
                >
                  {logoText || resolvedShopOrSpaceName.slice(0, 2).toUpperCase()}
                </text>
              </svg>
            )}
          </div>
        </div>

        {/* Shop or Space Name (Prominent Header) + Seller attribution (Subtitle) */}
        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <h3 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-[17px] leading-snug">
            {resolvedShopOrSpaceName}
          </h3>
          <p className="mt-0.5 truncate text-xs font-medium text-slate-500 leading-tight">
            {resolvedSellerSubtitle}
          </p>
        </div>
      </div>

      {/* ── 2x2 Refined Glassmorphic Stats Grid ── */}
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

        {/* 2. Years on Platform */}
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

        {/* 3. Products */}
        <div className="flex items-center gap-2 sm:gap-2.5 rounded-xl border border-white/80 bg-white/60 p-2 sm:p-2.5 shadow-2xs backdrop-blur-md transition-all hover:bg-white/80">
          <div className="flex h-7.5 w-7.5 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/50 bg-slate-100/70 text-slate-700">
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[10.5px] font-medium text-slate-500 leading-tight">Products</p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-bold leading-tight text-slate-900">{resolvedProductsCount}</p>
          </div>
        </div>

        {/* 4. Followers */}
        <div className="flex items-center gap-2 sm:gap-2.5 rounded-xl border border-white/80 bg-white/60 p-2 sm:p-2.5 shadow-2xs backdrop-blur-md transition-all hover:bg-white/80">
          <div className="flex h-7.5 w-7.5 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/50 bg-slate-100/70 text-slate-700">
            <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[10.5px] font-medium text-slate-500 leading-tight">Followers</p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-bold leading-tight text-slate-900">{resolvedFollowersCount}</p>
          </div>
        </div>
      </div>

      {/* ── Location Row with Interactive Full Address Hover Card ── */}
      <div
        className="relative px-3.5 py-1.5 flex items-center justify-center"
        onMouseEnter={() => setIsLocationHovered(true)}
        onMouseLeave={() => setIsLocationHovered(false)}
      >
        {/* Full Address Tooltip Popover (Single, pristine glassmorphic card with zero native tooltip duplication) */}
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
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Store Address</p>
                <div className="flex items-center gap-1.5">
                  {resolvedDistance && (
                    <span className="inline-flex items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-700">
                      {resolvedDistance}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer"
                    aria-label="Copy store address"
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

        {/* Location Row Trigger (No native title attribute to prevent duplicate browser tooltip) */}
        <div
          onFocus={() => setIsLocationHovered(true)}
          onBlur={() => setIsLocationHovered(false)}
          tabIndex={0}
          aria-label={`Store location: ${resolvedFullAddress}`}
          className="group/loc inline-flex cursor-pointer items-center justify-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-600 transition-colors hover:text-blue-600 focus:outline-hidden"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full transition-all group-hover/loc:bg-blue-100 group-hover/loc:text-blue-600 group-hover/loc:scale-110">
            <svg className="h-3.5 w-3.5 shrink-0 text-slate-500 transition-colors group-hover/loc:text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </span>
          <span className="truncate">{resolvedLocation}</span>
        </div>
      </div>

      {/* ── Refined Bottom Action Row ── */}
      <div className="mt-auto flex items-center gap-2 sm:gap-2.5 px-3.5 pb-3.5 pt-1">
        {/* MESSAGE Button */}
        <button
          type="button"
          onClick={handleMessage}
          className="group flex h-9 w-9 sm:h-9.5 sm:w-9.5 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full border border-white/90 bg-white/70 shadow-2xs backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-white hover:shadow-xs active:scale-95"
          aria-label="Message seller"
          title="Message seller"
        >
          <svg className="h-3.5 w-3.5 text-slate-700 transition-colors group-hover:text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <span className="text-[6.5px] font-bold tracking-wider uppercase text-slate-600 transition-colors group-hover:text-blue-600">
            MESSAGE
          </span>
        </button>

        {/* Visit Shop Button */}
        <button
          type="button"
          onClick={handleVisitShop}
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
