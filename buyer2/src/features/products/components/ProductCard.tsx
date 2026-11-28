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

type ProductCardProps = {
  image?: string;
  logoImage?: string;
  discountBadge?: string;
  storeName?: string;
  title?: string;
  rating?: string | number;
  reviewsCount?: string | number;
  soldCount?: string | number;
  price?: string;
  oldPrice?: string;
  shippingText?: string;
  stockText?: string;
  isVerified?: boolean;
  verificationLevel?: string;
  href?: string;
  actionLabel?: string;
  onActionClick?: () => void;
  onAddToCart?: () => void;
  onAddToWishlist?: () => void;
  itemId?: string;
  currency?: string;
  unitPrice?: number;
  preventActionNavigation?: boolean;
  fluidLayout?: boolean;
  className?: string;

  // Canonical standardized props
  product_id?: string;
  product_name?: string;
  product_price?: number;
  product_discount_price?: number;
  product_images?: string[];
  shop_name?: string;
  shop_id?: string;
  seller_id?: string;
  shop_logo_url?: string;
  item_id?: string;
};

const parseItemIdFromHref = (href?: string) => {
  if (!href) {
    return "";
  }

  const withoutQuery = href.split("?")[0]?.replace(/\/+$/, "") ?? "";
  return decodeURIComponent(withoutQuery.split("/").pop() ?? "");
};

export const ProductCard = memo(function ProductCard({
  image,
  logoImage,
  discountBadge,
  storeName,
  title,
  rating = 0,
  reviewsCount = 0,
  soldCount,
  price,
  oldPrice,
  currency = "$",
  unitPrice,
  shippingText = "Free shipping",
  stockText = "In Stock",
  isVerified,
  verificationLevel,
  href,
  actionLabel = "View Product",
  onActionClick,
  onAddToWishlist,
  itemId,
  preventActionNavigation = false,
  className = "",
  product_id,
  product_name,
  product_price,
  product_discount_price,
  product_images,
  shop_name,
  shop_logo_url,
  item_id,
}: ProductCardProps) {
  const resolvedItemId = item_id || itemId || product_id || parseItemIdFromHref(href);
  const resolvedTitle = product_name || title || "";
  const resolvedImage = (product_images && product_images[0]) || image || "/images/placeholder-product.svg";
  const resolvedStoreName = shop_name || storeName || "";
  const effectiveBasePrice = product_price ?? unitPrice;
  const hasValidDiscount = Boolean(
    product_discount_price != null &&
    effectiveBasePrice != null &&
    product_discount_price > 0 &&
    product_discount_price < effectiveBasePrice
  );
  const calculatedDiscountPercent = hasValidDiscount && effectiveBasePrice
    ? Math.round(((effectiveBasePrice - (product_discount_price ?? 0)) / effectiveBasePrice) * 100)
    : 0;
  const resolvedDiscountBadge =
    discountBadge ??
    (calculatedDiscountPercent > 0 ? `${calculatedDiscountPercent}% OFF` : undefined);
  const resolvedOldPrice = oldPrice ?? (hasValidDiscount && effectiveBasePrice ? `${currency}${effectiveBasePrice.toFixed(2)}` : undefined);
  const resolvedPrice = price ?? (product_discount_price ? `${currency}${product_discount_price.toFixed(2)}` : effectiveBasePrice ? `${currency}${effectiveBasePrice.toFixed(2)}` : `${currency}0.00`);
  const resolvedLogoImage = (shop_logo_url || logoImage)?.trim() || resolvedImage;

  const numericRating = typeof rating === "number" ? rating : Number.parseFloat(String(rating ?? 0));
  const safeRating = Number.isFinite(numericRating) ? Math.max(0, numericRating) : 0;
  const numericReviewsCount =
    typeof reviewsCount === "number"
      ? reviewsCount
      : reviewsCount != null
      ? Number.parseInt(String(reviewsCount), 10) || 0
      : 0;
  const safeReviewsCount = Math.max(0, numericReviewsCount);
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isWatchlistBusy, setIsWatchlistBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");

  const isInStock = !stockText?.toLowerCase().includes("out of stock");

  const handleActionButtonClick = () => {
    onActionClick?.();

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

  const handleAddToWishlist = async () => {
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
          item_type: "product",
          item_id: resolvedItemId,
          order_item_name: resolvedTitle,
          order_item_thumbnail: resolvedImage,
        });
      }

      setActionFeedbackVariant("success");
      setActionFeedback("Added to watchlist.");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add item to watchlist.";
      setActionFeedbackVariant("error");
      setActionFeedback(message);
    } finally {
      setIsWatchlistBusy(false);
    }
  };

  return (
    <CardWrapper className={`group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-500/10 ${className}`}>
      {/* ── Product image ── */}
      <div className="relative aspect-4/3 w-full overflow-hidden">
        {href ? (
          <Link href={href} aria-label={`View ${resolvedTitle}`} className="block h-full">
            <EcomImage className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" src={resolvedImage} alt={resolvedTitle} width={800} height={600} />
          </Link>
        ) : (
          <EcomImage className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" src={resolvedImage} alt={resolvedTitle} width={800} height={600} />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

        {/* top-left badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-md backdrop-blur-sm">
              <AppIcon name="check-circle" />
              {verificationLevel || "Verified"}
            </span>
          )}
          {resolvedDiscountBadge && (
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow-md backdrop-blur-sm ${resolvedDiscountBadge === "NEW" ? "bg-emerald-500/90" : "bg-rose-500/90"}`}>
              {resolvedDiscountBadge}
            </span>
          )}
        </div>

        {/* top-right stock badge */}
        <div className="pointer-events-none absolute right-3 top-3">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow-md backdrop-blur-sm ${isInStock ? "bg-emerald-500/90" : "bg-red-500/90"}`}>
            <span className={`inline-block h-1.5 w-1.5 rounded-full ${isInStock ? "bg-white animate-pulse" : "bg-red-200"}`} />
            {isInStock ? "In Stock" : "Out of Stock"}
          </span>
        </div>
      </div>

      {/* ── Content area ── */}
      <div className="relative flex flex-1 flex-col gap-3 px-4 pb-4 pt-7">
        {/* offset store logo */}
        <div className="absolute -top-5 left-4">
          <div className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-md">
            <EcomImage src={resolvedLogoImage} alt={`${resolvedStoreName} logo`} fill sizes="40px" className="object-cover" />
          </div>
        </div>

        {/* title */}
        <div className="min-w-0">
          {href ? (
            <Link href={href} className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition-colors hover:text-amber-600">
              {resolvedTitle}
            </Link>
          ) : (
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900">{resolvedTitle}</h3>
          )}
        </div>

        {/* rating */}
        <div className="flex items-center gap-1.5">
          <RatingStars rating={safeRating} sizeClass="text-xs" activeColorClass="text-amber-500" />
          <span className="text-xs font-semibold text-slate-800">{safeRating.toFixed(1)}</span>
          <span className="text-[11px] text-slate-500">
            ({safeReviewsCount.toLocaleString()} {safeReviewsCount === 1 ? "review" : "reviews"})
          </span>
          {soldCount != null && (
            <span className="text-[11px] text-slate-400">
              · {typeof soldCount === "number" ? soldCount.toLocaleString() : soldCount} sold
            </span>
          )}
        </div>

        {/* price row */}
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-slate-900">{resolvedPrice}</span>
          {resolvedOldPrice && <span className="text-xs text-slate-400 line-through">{resolvedOldPrice}</span>}
          {resolvedDiscountBadge && resolvedDiscountBadge !== "NEW" && (
            <span className="ml-auto rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
              {resolvedDiscountBadge}
            </span>
          )}
        </div>

        {/* shipping */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <AppIcon name="truck-fast" className="text-amber-500" />
          <span className="line-clamp-1">{shippingText}</span>
        </div>

        {/* actions */}
        <div className="mt-auto flex gap-2 pt-1">
          <button
            className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 text-xs sm:text-sm font-bold text-slate-950 shadow-xs transition-all duration-200 hover:brightness-105 active:scale-95 disabled:cursor-wait disabled:opacity-80"
            type="button"
            onClick={handleActionButtonClick}
            disabled={isNavigating}
            aria-busy={isNavigating}
          >
            {isNavigating && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />}
            <span>{isNavigating ? "Opening..." : actionLabel}</span>
          </button>
          <button
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all duration-200 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-70 active:scale-95"
            type="button"
            aria-label="Add product to watchlist"
            onClick={() => void handleAddToWishlist()}
            disabled={isWatchlistBusy}
            aria-busy={isWatchlistBusy}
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

ProductCard.displayName = "ProductCard";
