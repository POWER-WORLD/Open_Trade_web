"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { CardWrapper } from "@/components/ui/CardWrapper";
import { RatingStars } from "@/components/ui/RatingStars";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import { getShopDetailHref } from "@/utils/detailRoutes";

type ShopCardProps = {
  shopId?: string;
  slug: string;
  bannerImage?: string;
  logoImage?: string;
  logoBg: string;
  logoText: string;
  name: string;
  description: string;
  tagline?: string;
  status?: string;
  rating: string | number;
  reviewsCount: string | number;
  productsCount: string | number;
  followersCount: string | number;
  tags?: { name: string; color: string }[];
  isVerified?: boolean;
  verificationLevel?: string;
  onVisitShop?: () => void;
  href?: string;
  actionLabel?: string;
  fluidLayout?: boolean;
};

const fallbackBannerImage = "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800&q=80";

export function ShopCard({
  shopId,
  slug,
  bannerImage,
  logoImage,
  logoBg,
  logoText,
  name,
  description,
  tagline,
  status,
  rating,
  reviewsCount,
  productsCount,
  followersCount,
  isVerified,
  verificationLevel,
  onVisitShop,
  href,
  actionLabel = "Visit Shop",
}: ShopCardProps) {
  const parsedRating = typeof rating === "number" ? rating : Number.parseFloat(rating);
  const shopHref = href ?? getShopDetailHref(slug);
  const resolvedBannerImage = bannerImage?.trim() || fallbackBannerImage;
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

  const handleWatchlist = async () => {
    setActionFeedback("");

    if (!ensureAuthenticated()) {
      return;
    }

    setIsWatchlistBusy(true);

    try {
      await buyerApi.addWishlistItem({
        item_type: "shop",
        item_id: shopId || slug,
        title: name,
        thumbnail: logoImage || bannerImage || undefined,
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
    <CardWrapper className="group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-xl">
      {/* ── Banner image ── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          src={resolvedBannerImage}
          alt={name}
          width={800}
          height={600}
          unoptimized={resolvedBannerImage.startsWith("http")}
        />
        {/* gradient overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* badges */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-md backdrop-blur-sm">
                <i className="fa-solid fa-check-circle" />
                {verificationLevel || "Verified"}
              </span>
            )}
          </div>
          {status && (
            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-md backdrop-blur-sm ${status === "active" ? "bg-emerald-500/90" : "bg-slate-600/90"}`}>
              {status}
            </span>
          )}
        </div>
      </div>

      {/* ── Content area ── */}
      <div className="relative flex flex-1 flex-col gap-3 px-4 pb-4 pt-7">
        {/* offset logo */}
        <div className="absolute -top-5 left-4">
          {logoImage ? (
            <div className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-md">
              <Image src={logoImage} alt={`${name} logo`} fill sizes="40px" className="object-cover" unoptimized={logoImage.startsWith("http")} />
            </div>
          ) : (
            <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-md ${logoBg}`}>
              {logoText}
            </div>
          )}
        </div>

        {/* name + tagline */}
        <div className="min-w-0">
          <h3 className="line-clamp-1 text-sm font-bold text-slate-900">{name}</h3>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{tagline || description}</p>
        </div>

        {/* rating */}
        <div className="flex items-center gap-1.5">
          <RatingStars rating={Number.isNaN(parsedRating) ? 0 : parsedRating} sizeClass="text-xs" activeColorClass="text-primary" />
          <span className="text-xs font-semibold text-slate-800">{rating}</span>
          <span className="text-[11px] text-slate-500">({reviewsCount} ratings)</span>
        </div>

        {/* stats */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-center">
          <div>
            <p className="text-sm font-bold text-slate-900">{productsCount}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Products</p>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{followersCount}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Followers</p>
          </div>
        </div>

        {/* actions */}
        <div className="mt-auto flex gap-2 pt-1">
          <button
            type="button"
            onClick={handleVisitShop}
            disabled={isNavigating}
            aria-busy={isNavigating}
            className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors duration-200 hover:bg-primary-dark disabled:cursor-wait disabled:opacity-80"
          >
            <i className="fa-solid fa-store text-xs" />
            {isNavigating ? "Opening..." : actionLabel}
          </button>
          <button
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition-all duration-200 hover:border-primary hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
            type="button"
            aria-label="Add shop to favorites"
            onClick={() => void handleWatchlist()}
            disabled={isWatchlistBusy}
          >
            <i className="fa-solid fa-heart text-sm" />
          </button>
        </div>

        <ResponseAlert message={actionFeedback} variant={actionFeedbackVariant} />
      </div>
    </CardWrapper>
  );
}
