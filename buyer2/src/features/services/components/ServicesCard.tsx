"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { CardWrapper } from "@/components/ui/CardWrapper";
import { RatingStars } from "@/components/ui/RatingStars";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";

type ServicesCardProps = {
  serviceTitle: string;
  serviceCategory: string;
  description: string;
  price: string | number;
  priceUnit: string;
  duration: string;
  rating: string | number;
  reviewsCount: string | number;
  image: string;
  providerName: string;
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
};

const parseItemIdFromHref = (href?: string) => {
  if (!href) {
    return "";
  }

  const withoutQuery = href.split("?")[0]?.replace(/\/+$/, "") ?? "";
  return decodeURIComponent(withoutQuery.split("/").pop() ?? "");
};

export function ServicesCard({
  serviceTitle,
  serviceCategory,
  description,
  price,
  priceUnit,
  duration,
  rating,
  reviewsCount,
  image,
  providerName,
  providerAvatarImage,
  isVerified,
  verificationLevel,
  availableNow,
  discountBadge,
  onBook,
  onAddToWishlist,
  itemId,
  href,
  currency,
  actionLabel = "View Service",
  preventActionNavigation,
}: ServicesCardProps) {
  const parsedRating = typeof rating === "number" ? rating : Number.parseFloat(String(rating));
  const resolvedProviderImage = providerAvatarImage?.trim() || image;
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isWatchlistBusy, setIsWatchlistBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");

  const resolvedItemId = itemId || parseItemIdFromHref(href);
  const priceNumber = typeof price === "number" ? price : Number.parseFloat(String(price));
  const formattedPrice = Number.isFinite(priceNumber)
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: (currency || "USD").toUpperCase(),
        maximumFractionDigits: 2,
      }).format(priceNumber)
    : String(price);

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
          title: serviceTitle,
          thumbnail: image,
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
    <CardWrapper className="group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-xl">
      {/* ── Image area ── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image src={image} alt={serviceTitle} width={800} height={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" unoptimized />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* top-left badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-md backdrop-blur-sm">
              <i className="fa-solid fa-check-circle" />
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
            <Image src={resolvedProviderImage} alt={`${providerName}`} fill sizes="40px" className="object-cover" unoptimized={resolvedProviderImage.startsWith("http")} />
          </div>
        </div>

        {/* title + description */}
        <div className="min-w-0">
          {href ? (
            <Link href={href} className="line-clamp-1 text-sm font-bold text-slate-900 transition-colors hover:text-primary">
              {serviceTitle}
            </Link>
          ) : (
            <h3 className="line-clamp-1 text-sm font-bold text-slate-900">{serviceTitle}</h3>
          )}
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{description}</p>
        </div>

        {/* price row */}
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-slate-900">{formattedPrice}</span>
          <span className="text-[11px] font-medium text-slate-400">{priceUnit}</span>
          {discountBadge && (
            <span className="ml-auto rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
              {discountBadge}
            </span>
          )}
        </div>

        {/* rating */}
        <div className="flex items-center gap-1.5">
          <RatingStars rating={Number.isNaN(parsedRating) ? 0 : parsedRating} sizeClass="text-xs" activeColorClass="text-primary" />
          <span className="text-xs font-semibold text-slate-800">{rating}</span>
          <span className="text-[11px] text-slate-500">({reviewsCount} reviews)</span>
        </div>

        {/* actions */}
        <div className="mt-auto flex gap-2 pt-1">
          <button
            onClick={handlePrimaryAction}
            className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors duration-200 hover:bg-primary-dark disabled:cursor-wait disabled:opacity-80"
            type="button"
            disabled={isNavigating}
            aria-busy={isNavigating}
          >
            {isNavigating ? "Opening..." : actionLabel}
          </button>

          <button
            onClick={() => void handleAddToWatchlist()}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition-all duration-200 hover:border-primary hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
            type="button"
            disabled={isWatchlistBusy}
            aria-label="Add service to watchlist"
          >
            <i className="fa-solid fa-heart text-sm" />
          </button>
        </div>

        <ResponseAlert message={actionFeedback} variant={actionFeedbackVariant} />
      </div>
    </CardWrapper>
  );
}
