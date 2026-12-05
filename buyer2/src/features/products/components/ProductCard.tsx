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
  discountBadge,
  storeName,
  title,
  rating = 0,
  reviewsCount = 0,
  price,
  oldPrice,
  currency = "INR",
  unitPrice,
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
  item_id,
}: ProductCardProps) {
  const resolvedItemId = item_id || itemId || product_id || parseItemIdFromHref(href);
  const resolvedTitle = product_name || title || "";
  const resolvedImage = (product_images && product_images[0]) || image || "/images/placeholder-product.svg";
  const resolvedStoreName = (shop_name || storeName || "").trim();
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
  const singleTopBadge = resolvedDiscountBadge || (isVerified ? (verificationLevel || "Verified") : undefined);
  const resolvedOldPrice = oldPrice ?? (hasValidDiscount && effectiveBasePrice ? formatMoney(effectiveBasePrice, currency) : undefined);
  const resolvedPrice = price ?? formatMoney(product_discount_price || effectiveBasePrice || 0, currency);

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
    <CardWrapper className={`group flex h-full w-full min-w-[280px] sm:min-w-[300px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-500/10 ${className}`}>
      {/* ── 1. Product Image + Max 1 Clean Badge ── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {href ? (
          <Link href={href} aria-label={`View ${resolvedTitle}`} className="block h-full">
            <EcomImage className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" src={resolvedImage} alt={resolvedTitle} width={800} height={600} />
          </Link>
        ) : (
          <EcomImage className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" src={resolvedImage} alt={resolvedTitle} width={800} height={600} />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

        {singleTopBadge && (
          <div className="pointer-events-none absolute left-3 top-3">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-sm backdrop-blur-sm ${
                resolvedDiscountBadge === "NEW"
                  ? "bg-emerald-600/95"
                  : resolvedDiscountBadge
                  ? "bg-rose-600/95"
                  : "bg-slate-900/85"
              }`}
            >
              {!resolvedDiscountBadge && isVerified && <AppIcon name="check-circle" aria-hidden="true" />}
              {singleTopBadge}
            </span>
          </div>
        )}
      </div>

      {/* ── Content Area (5–6 Key Points) ── */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        {/* 2. Store Name (1 concise line) */}
        <p className="min-h-[1rem] truncate text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {resolvedStoreName || "Verified Store"}
        </p>

        {/* 3. Product Title */}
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
          <RatingStars rating={safeRating} sizeClass="text-xs" activeColorClass="text-amber-500" />
          <span className="text-xs font-semibold text-slate-800">{safeRating.toFixed(1)}</span>
          <span className="text-[11px] text-slate-500">({safeReviewsCount.toLocaleString()})</span>
        </div>

        {/* 5. Price (+ optional strikethrough MRP) */}
        <div className="flex min-h-[1.5rem] items-baseline gap-2">
          <span className="text-base font-bold text-slate-900">{resolvedPrice}</span>
          {resolvedOldPrice && <span className="text-xs text-slate-400 line-through">{resolvedOldPrice}</span>}
        </div>

        {/* 6. Primary Action + Wishlist */}
        <div className="mt-auto flex gap-2 pt-1.5">
          <button
            className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 text-xs sm:text-sm font-bold text-slate-950 shadow-xs transition-all duration-200 hover:brightness-105 active:scale-95 disabled:cursor-wait disabled:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            type="button"
            onClick={handleActionButtonClick}
            disabled={isNavigating}
            aria-busy={isNavigating}
          >
            {isNavigating && <CircularSpinner sizeClass="h-4 w-4" colorClass="border-slate-950" />}
            <span>{isNavigating ? "Opening..." : actionLabel}</span>
          </button>
          <button
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all duration-200 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-70 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            type="button"
            aria-label="Add product to watchlist"
            onClick={() => void handleAddToWishlist()}
            disabled={isWatchlistBusy}
            aria-busy={isWatchlistBusy}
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

ProductCard.displayName = "ProductCard";
