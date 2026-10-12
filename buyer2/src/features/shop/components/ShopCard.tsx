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
  shop_slug?: string;
  shop_logo_url?: string;
  shop_banner_url?: string;
  shop_description?: string;
  shop_status?: string;
  shop_address?: string;
  shop_city?: string;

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
const fallbackLogoImage = "/images/seller_pk_avatar.png";

function formatRating(val: string | number | undefined, fallback: string): string {
  if (val === undefined || val === null || val === "") return fallback;
  const num = typeof val === "number" ? val : Number.parseFloat(String(val));
  if (Number.isNaN(num) || num <= 0) return fallback;
  return num.toFixed(1);
}

function formatReviewsCount(val: string | number | undefined, fallback: string): string {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "number") {
    if (val === 0) return fallback;
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k+ Reviews`;
    return `${val} Reviews`;
  }
  const str = String(val).trim();
  if (str.toLowerCase().includes("review")) return str;
  return `${str} Reviews`;
}

function formatProductsCount(val: string | number | undefined, fallback: string): string {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "number") {
    if (val === 0) return fallback;
    return `${val.toLocaleString()}+`;
  }
  return String(val);
}

function formatFollowersCount(val: string | number | undefined, fallback: string): string {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "number") {
    if (val === 0) return fallback;
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k+`;
    return `${val}+`;
  }
  return String(val);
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
  shop_slug,
  shop_logo_url,
  shop_banner_url,
  shop_description,
  shop_status,
  shop_address,
  shop_city,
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
  const resolvedName = shop_name || name || "";
  const resolvedBannerImage = shop_banner_url || bannerImage?.trim() || fallbackBannerImage;
  const resolvedLogoImage = shop_logo_url || logoImage || fallbackLogoImage;

  // 1. Seller Type displayed on top-left badge (swapped: "INDIVIDUAL SELLER")
  const rawSellerType =
    seller_type ||
    sellerType ||
    seller_category ||
    sellerCategory ||
    "Individual Seller";
  const resolvedSellerTypeBadge = rawSellerType.toUpperCase();

  // 2. Seller Name (demoted from ultra-heavy to sleek font-bold)
  const resolvedSellerName = seller_full_name || seller_name || sellerName || resolvedName || "Pawan Kumar";

  // 3. Shop Type / Category displayed below seller name (e.g. "Goods Seller")
  const resolvedShopTypeSubtitle =
    shop_type ||
    shopType ||
    (tags?.[0]?.name ? `${tags[0].name} Seller` : undefined) ||
    tagline ||
    (description && description.length < 35 ? description : undefined) ||
    "Goods Seller";

  // Discount badge
  const resolvedDiscount = discount_badge || discountBadge || "20% OFF";
  const discountTokens = resolvedDiscount.trim().split(/\s+/);
  const discountPercent = discountTokens[0] || "20%";
  const discountSuffix = discountTokens.slice(1).join(" ") || "OFF";

  // Years on platform
  const resolvedYears = years_on_platform !== undefined && years_on_platform !== null && years_on_platform !== ""
    ? (typeof years_on_platform === "number" ? `${years_on_platform}+ Years` : String(years_on_platform))
    : (yearsOnPlatform !== undefined && yearsOnPlatform !== null && yearsOnPlatform !== ""
      ? (typeof yearsOnPlatform === "number" ? `${yearsOnPlatform}+ Years` : String(yearsOnPlatform))
      : "5+ Years");

  // Stats formatting
  const resolvedRating = formatRating(rating, "4.9");
  const resolvedReviewsCount = formatReviewsCount(reviewsCount, "1.2k+ Reviews");
  const resolvedProductsCount = formatProductsCount(productsCount, "1,250+");
  const resolvedFollowersCount = formatFollowersCount(followersCount, "8.5k+");

  // Location
  const defaultLocation = "123 Artisan Lane, Mumbai | 2.5 km away";
  const resolvedLocation = location_text || locationText || (
    shop_address
      ? `${shop_address}${shop_city ? `, ${shop_city}` : ""} | 2.5 km away`
      : defaultLocation
  );

  const shopHref = href ?? getShopDetailHref(resolvedSlug);
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isWatchlistBusy, setIsWatchlistBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");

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
        order_item_name: resolvedSellerName,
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

      {/* ── Top Banner Image & Badges ── */}
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-t-[20px]">
        <Image
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          src={resolvedBannerImage}
          alt={resolvedSellerName}
          width={700}
          height={400}
          unoptimized={resolvedBannerImage.startsWith("http") || resolvedBannerImage.startsWith("/")}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10" />

        {/* Badges Overlay */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2">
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
          <div className="pointer-events-auto flex min-w-[46px] flex-col items-center justify-center rounded-xl border border-white/70 bg-gradient-to-tr from-[#99f6e4] via-[#c4b5fd] to-[#fbcfe8] px-2 py-0.5 text-center shadow-xs backdrop-blur-md select-none transition-transform hover:scale-105">
            <span className="text-xs font-bold leading-tight tracking-tight text-slate-950">{discountPercent}</span>
            <span className="text-[8.5px] font-semibold leading-none tracking-wider text-slate-800">{discountSuffix}</span>
          </div>
        </div>
      </div>

      {/* ── Seller Identity Row (Overlapping Avatar) ── */}
      <div className="relative z-10 -mt-7 sm:-mt-8 flex items-center gap-3 px-3.5">
        {/* Sleek metallic chrome bevel avatar ring */}
        <div className="relative shrink-0 rounded-full p-[2.5px] bg-gradient-to-b from-white via-slate-200 to-slate-400 shadow-md ring-1 ring-white/80">
          <div className="relative h-[56px] w-[56px] sm:h-[60px] sm:w-[60px] overflow-hidden rounded-full bg-gradient-to-br from-[#1e2633] via-[#2a3545] to-[#141b24] flex items-center justify-center border border-slate-500/25">
            {resolvedLogoImage ? (
              <Image
                src={resolvedLogoImage}
                alt={`${resolvedSellerName} logo`}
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
                  {logoText || resolvedSellerName.slice(0, 2).toUpperCase()}
                </text>
              </svg>
            )}
          </div>
        </div>

        {/* Seller Name & Shop Type Subtitle */}
        <div className="min-w-0 flex-1 pt-3">
          <h3 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg leading-snug">
            {resolvedSellerName}
          </h3>
          <p className="mt-0.5 truncate text-xs font-medium text-slate-500 leading-tight">
            {resolvedShopTypeSubtitle}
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
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[10.5px] font-medium text-slate-500 leading-tight">Followers</p>
            <p className="mt-0.5 truncate text-xs sm:text-sm font-bold leading-tight text-slate-900">{resolvedFollowersCount}</p>
          </div>
        </div>
      </div>

      {/* ── Location Row ── */}
      <div className="flex items-center justify-center gap-1.5 px-3.5 py-1 text-[11px] sm:text-xs font-medium text-slate-600 text-center">
        <svg className="h-3.5 w-3.5 shrink-0 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="truncate">{resolvedLocation}</span>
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
