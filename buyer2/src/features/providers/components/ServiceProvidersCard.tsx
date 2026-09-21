"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { CardWrapper } from "@/components/ui/CardWrapper";
import { RatingStars } from "@/components/ui/RatingStars";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import { getProviderDetailHref } from "@/utils/detailRoutes";

type ServiceProvidersCardProps = {
  providerId?: string;
  slug?: string;
  bannerImage?: string;
  avatarBg?: string;
  avatarText?: string;
  avatarImage?: string;
  name?: string;
  providerType?: string;
  serviceCategory?: string;
  specialty?: string;
  tagline?: string;
  description?: string;
  rating?: string | number;
  reviewsCount?: string | number;
  experience?: string;
  jobsCompleted?: string | number;
  responseTime?: string;
  rateLabel?: string;
  rate?: string | number;
  tags?: { name: string; color?: string }[];
  isVerified?: boolean;
  verificationLevel?: string;
  onBook?: () => void;
  onViewProvider?: () => void;
  href?: string;
  actionLabel?: string;
  fluidLayout?: boolean;

  // Canonical standardized props
  provider_id?: string;
  seller_id?: string;
  provider_name?: string;
  provider_email?: string;
  provider_phone_number?: string;
  provider_logo_url?: string;
  provider_banner_url?: string;
  provider_description?: string;
  provider_experience?: number;
  provider_rating?: number;
  provider_status?: string;
};

const fallbackBannerImage = "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=800&q=80";

export function ServiceProvidersCard({
  providerId,
  slug = "",
  bannerImage,
  avatarBg,
  avatarText,
  avatarImage,
  name = "",
  specialty = "",
  tagline,
  description = "",
  rating,
  reviewsCount,
  experience,
  jobsCompleted,
  responseTime,
  isVerified,
  verificationLevel,
  onBook,
  onViewProvider,
  href,
  actionLabel = "View Provider",
  provider_id,
  seller_id: _seller_id,
  provider_name,
  provider_email: _provider_email,
  provider_phone_number: _provider_phone_number,
  provider_logo_url,
  provider_banner_url,
  provider_description,
  provider_experience,
  provider_rating,
  provider_status: _provider_status,
}: ServiceProvidersCardProps) {
  const resolvedProviderId = provider_id || providerId || "";
  const resolvedSlug = slug || resolvedProviderId;
  const resolvedName = provider_name || name || "";
  const resolvedDescription = provider_description || description || "";
  const resolvedBannerImage = provider_banner_url || bannerImage?.trim() || fallbackBannerImage;
  const resolvedAvatarImage = provider_logo_url || avatarImage;
  const resolvedRating = provider_rating ?? rating ?? 4.8;
  const resolvedExperience = provider_experience ? `${provider_experience} yrs` : experience;

  const parsedRating = typeof resolvedRating === "number" ? resolvedRating : Number.parseFloat(String(resolvedRating));
  const providerHref = href ?? getProviderDetailHref(resolvedSlug);
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isWatchlistBusy, setIsWatchlistBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");

  const handlePrimaryAction = () => {
    onViewProvider?.();
    onBook?.();
    setIsNavigating(true);
    router.push(providerHref);
  };

  const ensureAuthenticated = () => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || providerHref || "/shops";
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
        item_type: "provider",
        item_id: resolvedProviderId || resolvedSlug,
        order_item_name: resolvedName,
        order_item_thumbnail: resolvedAvatarImage || resolvedBannerImage || undefined,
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
    <CardWrapper className="group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:scale-[1.01] hover:shadow-xl">
      {/* ── Banner image ── */}
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Image
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          src={resolvedBannerImage}
          alt={resolvedName}
          width={800}
          height={600}
          unoptimized={resolvedBannerImage.startsWith("http")}
        />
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
        </div>
      </div>

      {/* ── Content area ── */}
      <div className="relative flex flex-1 flex-col gap-3 px-4 pb-4 pt-7">
        {/* offset avatar */}
        <div className="absolute -top-5 left-4">
          {resolvedAvatarImage ? (
            <div className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-slate-100 shadow-md">
              <Image className="h-full w-full object-cover" src={resolvedAvatarImage} alt={resolvedName} fill sizes="40px" unoptimized />
            </div>
          ) : (
            <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-white text-xs font-bold text-white shadow-md ${avatarBg || "bg-indigo-500"}`}>
              {avatarText || (resolvedName ? resolvedName.substring(0, 2).toUpperCase() : "SP")}
            </div>
          )}
        </div>

        {/* name + tagline/description */}
        <div className="min-w-0">
          <h3 className="line-clamp-1 text-sm font-bold text-slate-900">{resolvedName}</h3>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{tagline || resolvedDescription || specialty}</p>
        </div>

        {/* rating */}
        <div className="flex items-center gap-1.5">
          <RatingStars rating={Number.isNaN(parsedRating) ? 4.8 : parsedRating} sizeClass="text-xs" activeColorClass="text-primary" />
          <span className="text-xs font-semibold text-slate-800">{typeof resolvedRating === "number" ? resolvedRating.toFixed(1) : resolvedRating}</span>
          <span className="text-[11px] text-slate-500">({reviewsCount || "0"} reviews)</span>
        </div>

        {/* stats */}
        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-center">
          <div>
            <p className="text-xs font-bold text-slate-900">{resolvedExperience || "N/A"}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Experience</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">{jobsCompleted || "0"}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Jobs</p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">{responseTime || "N/A"}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Response</p>
          </div>
        </div>

        {/* actions */}
        <div className="mt-auto flex gap-2 pt-1">
          <button
            type="button"
            onClick={handlePrimaryAction}
            disabled={isNavigating}
            aria-busy={isNavigating}
            className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors duration-200 hover:bg-primary-dark disabled:cursor-wait disabled:opacity-80"
          >
            <i className="fa-solid fa-calendar-check text-xs" />
            {isNavigating ? "Opening..." : actionLabel}
          </button>
          <button
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition-all duration-200 hover:border-primary hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
            type="button"
            aria-label="Favorite provider"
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
