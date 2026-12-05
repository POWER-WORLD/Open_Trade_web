"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { memo, useState } from "react";

import { CardWrapper } from "@/components/ui/CardWrapper";
import { EcomImage } from "@/components/ui/EcomImage";
import { RatingStars } from "@/components/ui/RatingStars";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { CircularSpinner } from "@/components/ui/SkeletonLoader";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import { AppIcon } from "@/components/ui/AppIcon";
import { formatMoney } from "@/utils/formatters";

type ServicesCardProps = {
  serviceTitle?: string;
  description?: string;
  price?: string | number;
  priceUnit?: string;
  duration?: string;
  rating?: string | number;
  reviewsCount?: string | number;
  image?: string;
  providerName?: string;
  providerAvatarImage?: string;
  tags?: { name: string; color: string }[];
  isPopular?: boolean;
  isVerified?: boolean;
  verificationLevel?: string;
  availableNow?: boolean;
  discountBadge?: string;
  onBook?: () => void;
  onAddToCart?: () => void;
  onAddToWishlist?: () => void;
  itemId?: string;
  currency?: string;
  href?: string;
  actionLabel?: string;
  preventActionNavigation?: boolean;
  fluidLayout?: boolean;
  className?: string;

  // Canonical standardized props
  service_id?: string;
  provider_id?: string;
  provider_name?: string;
  provider_logo_url?: string;
  seller_id?: string;
  service_name?: string;
  service_description?: string;
  service_price?: number;
  categories?: string[];
  subcategories?: string[];
  service_status?: string;
  service_images?: string[];
  item_id?: string;
};

const parseItemIdFromHref = (href?: string) => {
  if (!href) {
    return "";
  }

  const withoutQuery = href.split("?")[0]?.replace(/\/+$/, "") ?? "";
  return decodeURIComponent(withoutQuery.split("/").pop() ?? "");
};

export const ServicesCard = memo(function ServicesCard({
  serviceTitle = "",
  price = 0,
  priceUnit = "fixed",
  duration = "60 min",
  rating = 0,
  reviewsCount = 0,
  image = "",
  providerName = "Service Provider",
  availableNow,
  discountBadge,
  isVerified,
  onBook,
  onAddToWishlist,
  itemId,
  href,
  currency = "INR",
  actionLabel = "View Service",
  preventActionNavigation,
  className = "",
  service_id,
  provider_name,
  service_name,
  service_price,
  service_images,
  item_id,
}: ServicesCardProps) {
  const resolvedItemId = item_id || itemId || service_id || parseItemIdFromHref(href);
  const resolvedTitle = service_name || serviceTitle || "";
  const resolvedImage = (service_images && service_images[0]) || image || "/images/placeholder-service.svg";
  const resolvedPrice = service_price != null ? service_price : price;
  const resolvedProviderName = (provider_name || providerName || "Service Provider").trim();
  const singleTopBadge = discountBadge || (availableNow ? "Available" : isVerified ? "Verified" : undefined);

  const parsedRating = typeof rating === "number" ? rating : Number.parseFloat(String(rating || 0));
  const safeRating = Number.isFinite(parsedRating) && parsedRating > 0 ? parsedRating.toFixed(1) : "0.0";
  const parsedReviewsCount = typeof reviewsCount === "number" ? reviewsCount : Number.parseInt(String(reviewsCount || 0), 10);
  const safeReviewsCount = Number.isFinite(parsedReviewsCount) && parsedReviewsCount > 0 ? parsedReviewsCount : 0;
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isWatchlistBusy, setIsWatchlistBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");

  const priceNumber = typeof resolvedPrice === "number" ? resolvedPrice : Number.parseFloat(String(resolvedPrice));
  const formattedPrice = Number.isFinite(priceNumber)
    ? formatMoney(priceNumber, currency || "INR")
    : String(resolvedPrice);

  const handlePrimaryAction = () => {
    onBook?.();

    if (!href || preventActionNavigation) {
      return;
    }

    setIsNavigating(true);
    router.push(href);
  };

  const ensureAuthenticated = () => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || href || "/shops";
    setAuthNotice("Please login to continue");
    setRedirectAfterLogin(redirectPath);
    router.push(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    return false;
  };

  const handleAddToWatchlist = async () => {
    if (!resolvedItemId) {
      return;
    }

    setActionFeedback("");

    if (!ensureAuthenticated()) {
      return;
    }

    setIsWatchlistBusy(true);

    try {
      if (onAddToWishlist) {
        onAddToWishlist();
      } else {
        await buyerApi.addWishlistItem({
          item_type: "service",
          item_id: resolvedItemId,
          order_item_name: resolvedTitle,
          order_item_thumbnail: resolvedImage,
        });
      }

      setActionFeedbackVariant("success");
      setActionFeedback("Added to watchlist.");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add service to watchlist.";
      setActionFeedbackVariant("error");
      setActionFeedback(message);
    } finally {
      setIsWatchlistBusy(false);
    }
  };

  return (
    <CardWrapper className={`group flex h-full w-full min-w-[280px] sm:min-w-[300px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-500/10 ${className}`}>
      {/* ── 1. Service Image + Max 1 Clean Badge ── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {href ? (
          <Link href={href} aria-label={`View ${resolvedTitle}`} className="block h-full">
            <EcomImage src={resolvedImage} alt={resolvedTitle} width={800} height={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          </Link>
        ) : (
          <EcomImage src={resolvedImage} alt={resolvedTitle} width={800} height={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

        {singleTopBadge && (
          <div className="pointer-events-none absolute left-3 top-3">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm backdrop-blur-sm ${
                discountBadge
                  ? discountBadge === "NEW"
                    ? "bg-emerald-600/95"
                    : "bg-rose-600/95"
                  : "bg-emerald-600/95"
              }`}
            >
              {singleTopBadge}
            </span>
          </div>
        )}
      </div>

      {/* ── Content Area (5–6 Key Points) ── */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        {/* 2. Provider Name (1 concise line) */}
        <p className="min-h-[1rem] truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {resolvedProviderName}
        </p>

        {/* 3. Service Title */}
        <div className="min-w-0 min-h-[2.5rem]">
          {href ? (
            <Link href={href} className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition-colors hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded">
              {resolvedTitle}
            </Link>
          ) : (
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900">{resolvedTitle}</h3>
          )}
        </div>

        {/* 4. Rating */}
        <div className="flex min-h-[1.25rem] items-center gap-1.5">
          <RatingStars rating={Number.isNaN(parsedRating) || parsedRating <= 0 ? 0 : parsedRating} sizeClass="text-xs" activeColorClass="text-amber-500" />
          <span className="text-xs font-semibold text-slate-800">{safeRating}</span>
          <span className="text-[11px] text-slate-500">({safeReviewsCount})</span>
        </div>

        {/* 5. Price + Duration / Delivery */}
        <div className="flex min-h-[1.5rem] items-baseline gap-2">
          <span className="text-base font-bold text-slate-900">{formattedPrice}</span>
          <span className="truncate text-[11px] font-medium text-slate-500">
            {priceUnit}{duration ? ` · ${duration}` : ""}
          </span>
        </div>

        {/* 6. Primary Action + Wishlist */}
        <div className="mt-auto flex gap-2 pt-1.5">
          <button
            onClick={handlePrimaryAction}
            className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 text-xs sm:text-sm font-bold text-slate-950 shadow-xs transition-all duration-200 hover:brightness-105 active:scale-95 disabled:cursor-wait disabled:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            type="button"
            disabled={isNavigating}
            aria-busy={isNavigating}
          >
            {isNavigating && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />}
            <span>{isNavigating ? "Opening..." : actionLabel}</span>
          </button>

          <button
            onClick={() => void handleAddToWatchlist()}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all duration-200 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-70 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            type="button"
            disabled={isWatchlistBusy}
            aria-busy={isWatchlistBusy}
            aria-label="Add service to watchlist"
          >
            {isWatchlistBusy ? (
              <CircularSpinner sizeClass="h-4 w-4" colorClass="border-amber-500" />
            ) : (
              <AppIcon name="heart" className="text-sm" aria-hidden="true" />
            )}
          </button>
        </div>

        <ResponseAlert message={actionFeedback} variant={actionFeedbackVariant} />
      </div>
    </CardWrapper>
  );
});

ServicesCard.displayName = "ServicesCard";
