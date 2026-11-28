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

type ServicesCardProps = {
  serviceTitle?: string;
  serviceCategory?: string;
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
  service_category_id?: string;
  service_subcategory_id?: string;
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
  description = "",
  price = 0,
  priceUnit = "fixed",
  duration = "60 min",
  rating = 0,
  reviewsCount = 0,
  image = "",
  providerName = "Service Provider",
  providerAvatarImage,
  availableNow,
  discountBadge,
  isVerified,
  verificationLevel,
  onBook,
  onAddToWishlist,
  itemId,
  href,
  currency,
  actionLabel = "View Service",
  preventActionNavigation,
  className = "",
  service_id,
  provider_name,
  provider_logo_url,
  service_name,
  service_description,
  service_price,
  service_images,
  item_id,
}: ServicesCardProps) {
  const resolvedItemId = item_id || itemId || service_id || parseItemIdFromHref(href);
  const resolvedTitle = service_name || serviceTitle || "";
  const resolvedDescription = service_description || description || "";
  const resolvedImage = (service_images && service_images[0]) || image || "/images/placeholder-service.svg";
  const resolvedPrice = service_price != null ? service_price : price;
  const resolvedProviderName = provider_name || providerName || "Service Provider";

  const parsedRating = typeof rating === "number" ? rating : Number.parseFloat(String(rating || 0));
  const safeRating = Number.isFinite(parsedRating) && parsedRating > 0 ? parsedRating.toFixed(1) : "0.0";
  const parsedReviewsCount = typeof reviewsCount === "number" ? reviewsCount : Number.parseInt(String(reviewsCount || 0), 10);
  const safeReviewsCount = Number.isFinite(parsedReviewsCount) && parsedReviewsCount > 0 ? parsedReviewsCount : 0;
  const resolvedProviderImage = provider_logo_url?.trim() || providerAvatarImage?.trim() || resolvedImage;
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isWatchlistBusy, setIsWatchlistBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");

  const priceNumber = typeof resolvedPrice === "number" ? resolvedPrice : Number.parseFloat(String(resolvedPrice));
  const formattedPrice = Number.isFinite(priceNumber)
    ? new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: (currency || "USD").toUpperCase(),
      maximumFractionDigits: 2,
    }).format(priceNumber)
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
    <CardWrapper className={`group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-xl ${className}`}>
      {/* ── Image area ── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <EcomImage src={resolvedImage} alt={resolvedTitle} width={800} height={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* top-left badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-md backdrop-blur-sm">
              <AppIcon name="check-circle" />
              {verificationLevel || "Verified"}
            </span>
          )}
          {discountBadge && (
            <span className="rounded-full bg-rose-500/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-md backdrop-blur-sm">
              {discountBadge}
            </span>
          )}
        </div>

        {/* top-right availability */}
        <div className="pointer-events-none absolute right-3 top-3">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow-md backdrop-blur-sm ${availableNow ? "bg-emerald-500/90" : "bg-slate-500/90"}`}>
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${availableNow ? "bg-white animate-pulse" : "bg-slate-300"}`} />
            {availableNow ? "Available Now" : "Unavailable"}
          </span>
        </div>
      </div>

      {/* ── Content area ── */}
      <div className="relative flex flex-1 flex-col gap-3 px-4 pb-4 pt-7">
        {/* offset avatar */}
        <div className="absolute -top-5 left-4">
          <div className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-md">
            <EcomImage src={resolvedProviderImage} alt={resolvedProviderName} fill sizes="40px" className="object-cover" />
          </div>
        </div>

        {/* title + description */}
        <div className="min-w-0">
          {href ? (
            <Link href={href} className="line-clamp-1 text-sm font-bold text-slate-900 transition-colors hover:text-amber-600">
              {resolvedTitle}
            </Link>
          ) : (
            <h3 className="line-clamp-1 text-sm font-bold text-slate-900">{resolvedTitle}</h3>
          )}
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{resolvedDescription}</p>
        </div>

        {/* price row */}
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-slate-900">{formattedPrice}</span>
          <span className="text-[11px] font-medium text-slate-400">{priceUnit}{duration ? ` • ${duration}` : ""}</span>
          {discountBadge && (
            <span className="ml-auto rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
              {discountBadge}
            </span>
          )}
        </div>

        {/* rating */}
        <div className="flex items-center gap-1.5">
          <RatingStars rating={Number.isNaN(parsedRating) || parsedRating <= 0 ? 0 : parsedRating} sizeClass="text-xs" activeColorClass="text-amber-500" />
          <span className="text-xs font-semibold text-slate-800">{safeRating}</span>
          <span className="text-[11px] text-slate-500">({safeReviewsCount} reviews)</span>
        </div>

        {/* actions */}
        <div className="mt-auto flex gap-2 pt-1">
          <button
            onClick={handlePrimaryAction}
            className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 text-xs sm:text-sm font-bold text-slate-950 shadow-xs transition-all duration-200 hover:brightness-105 active:scale-95 disabled:cursor-wait disabled:opacity-80"
            type="button"
            disabled={isNavigating}
            aria-busy={isNavigating}
          >
            {isNavigating && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />}
            <span>{isNavigating ? "Opening..." : actionLabel}</span>
          </button>

          <button
            onClick={() => void handleAddToWatchlist()}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all duration-200 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-70 active:scale-95"
            type="button"
            disabled={isWatchlistBusy}
            aria-busy={isWatchlistBusy}
            aria-label="Add service to watchlist"
          >
            {isWatchlistBusy ? (
              <CircularSpinner sizeClass="h-4 w-4" colorClass="border-amber-500" />
            ) : (
              <AppIcon name="heart" className="text-sm" />
            )}
          </button>
        </div>

        <ResponseAlert message={actionFeedback} variant={actionFeedbackVariant} />
      </div>
    </CardWrapper>
  );
});

ServicesCard.displayName = "ServicesCard";
