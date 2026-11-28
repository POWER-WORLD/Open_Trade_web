"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import type { ServiceProviderData } from "@/types/provider";
import type { ShopData } from "@/types/shop";
import { resolveImageList, resolveImageSource, shouldUnoptimizeImage } from "@/utils/imageSource";
import { AppIcon } from "@/components/ui/AppIcon";

type IndividualShopProviderBannerProps = {
  viewMode?: "shopDetail" | "providerDetail";
  entity: ShopData | ServiceProviderData;
  backHref: string;
  onBackToBrowse?: () => void;
};

const fallbackBanner = "/images/placeholder-store-banner.jpg";

type ProviderExtras = ServiceProviderData & {
  provider?: { avatar?: string; name?: string; role?: string; userId?: string; user_id?: string };
  contact?: { city?: string; country?: string };
  availability?: { workingHours?: string; emergencyAvailable?: boolean };
};

const getInitials = (value: string) =>
  value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

const isShopEntity = (entity: ShopData | ServiceProviderData) => {
  const maybeShop = entity as ShopData;
  const maybeProvider = entity as ServiceProviderData;

  if (typeof maybeShop.stats?.productsCount === "number") {
    return true;
  }

  if (typeof maybeProvider.stats?.servicesCount === "number" || Boolean(maybeProvider.serviceAreas?.length)) {
    return false;
  }

  return "seller" in maybeShop;
};

export function IndividualShopProviderBanner({ viewMode, entity, backHref, onBackToBrowse }: IndividualShopProviderBannerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [actionFeedback, setActionFeedback] = useState("");
  const [actionFeedbackVariant, setActionFeedbackVariant] = useState<"success" | "error">("success");
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowBusy, setIsFollowBusy] = useState(false);
  const [isShareBusy, setIsShareBusy] = useState(false);

  const inferredIsShop = isShopEntity(entity);
  const isShop = viewMode ? viewMode === "shopDetail" : inferredIsShop;
  const providerEntity = entity as ProviderExtras;
  const shopEntity = entity as ShopData;

  const title = isShop ? shopEntity.shop_name : providerEntity.provider_name;
  const name = title;
  const initials = getInitials(name || (isShop ? "Shop" : "Provider"));
  const tagline = isShop ? shopEntity.tagline : (providerEntity.tagline || providerEntity.provider_description);
  const description = isShop ? shopEntity.shop_description : providerEntity.provider_description;
  const bannerImage = resolveImageSource(isShop ? shopEntity.shop_banner_url : providerEntity.provider_banner_url) || fallbackBanner;
  const logoImage = resolveImageSource(isShop ? shopEntity.shop_logo_url : providerEntity.provider_logo_url);
  const galleryImages = resolveImageList(isShop ? shopEntity.media?.gallery : providerEntity.media?.gallery).slice(0, 8);
  const rawRating = isShop ? shopEntity.rating : providerEntity.provider_rating;
  const rating = typeof rawRating === "number" && !Number.isNaN(rawRating) && rawRating >= 0
    ? rawRating
    : (rawRating !== undefined && rawRating !== null && !Number.isNaN(Number(rawRating)) ? Number(rawRating) : 0);
  const rawReviewsCount = isShop ? shopEntity.reviewsCount : providerEntity.reviewsCount;
  const reviewsCount = typeof rawReviewsCount === "number" && !Number.isNaN(rawReviewsCount) && rawReviewsCount >= 0
    ? rawReviewsCount
    : (rawReviewsCount !== undefined && rawReviewsCount !== null && !Number.isNaN(Number(rawReviewsCount)) ? Number(rawReviewsCount) : 0);
  const categories = (isShop ? shopEntity.seller_space_categories : providerEntity.seller_space_categories) ?? [];
  const tags = (isShop ? shopEntity.tags?.map((tag) => tag.name) : (providerEntity.tags ?? []).map((tag) => tag.name)) ?? [];
  const rawSellerName = isShop ? shopEntity.seller_full_name : providerEntity.provider_name;
  const ownerName = rawSellerName && rawSellerName.trim().length > 0
    ? rawSellerName.trim()
    : isShop ? "Shop Owner" : "Service Provider";
  const ownerRole = (isShop ? shopEntity.seller?.role : (providerEntity.provider?.role || providerEntity.seller_space_categories?.[0])) || "Professional Service";
  const rawOwnerAvatar = resolveImageSource(
    isShop ? shopEntity.seller_profile_image : (providerEntity.provider_logo_url || "")
  );
  // Owner personal photo must be a personal photo, not the shop logo or cover banner
  const ownerAvatar = (rawOwnerAvatar && rawOwnerAvatar !== logoImage && rawOwnerAvatar !== bannerImage)
    ? rawOwnerAvatar
    : "";
  const isVerified = isShop ? shopEntity.isVerified : Boolean(providerEntity.isVerified);
  const verificationLevel = (isShop ? shopEntity.verificationLevel : providerEntity.verificationLevel) || "Verified";

  const locationLabel = isShop
    ? [shopEntity.contact?.city || shopEntity.shop_city, shopEntity.contact?.country || shopEntity.shop_country].filter(Boolean).join(", ")
    : [providerEntity.contact?.city, providerEntity.contact?.country].filter(Boolean).join(", ") || (providerEntity.serviceAreas ?? []).slice(0, 2).join(", ");

  const responseLabel = isShop
    ? (shopEntity.stats?.avgResponseTimeHours ? `Avg response ${shopEntity.stats.avgResponseTimeHours}h` : "Fast response")
    : providerEntity.stats?.avgResponseTimeHours
      ? `Avg response ${providerEntity.stats.avgResponseTimeHours}h`
      : "Fast response";

  const availabilityLabel = isShop
    ? (shopEntity.delivery?.estimatedDeliveryDays ? `${shopEntity.delivery.estimatedDeliveryDays} day delivery window` : "Standard delivery")
    : providerEntity.availability?.workingHours || (providerEntity.availability?.emergencyAvailable ? "Emergency support available" : "Scheduled appointments");
  const ownerInitials = getInitials(ownerName);
  const seller_id = isShop
    ? (shopEntity.seller_id ?? shopEntity.seller?.user_id ?? shopEntity.shop_id ?? "")
    : (providerEntity.seller_id ?? providerEntity.provider?.user_id ?? providerEntity.provider_id ?? "");

  const resolvedTargetId = isShop
    ? (shopEntity.shop_id || shopEntity.id || shopEntity.slug || shopEntity.shop_slug || entity.id)
    : (providerEntity.provider_id || providerEntity.id || providerEntity.slug || entity.id);

  // Check initial follow status for authenticated buyer
  useEffect(() => {
    let isSubscribed = true;
    if (!isAuthenticated()) {
      setIsFollowing(false);
      return;
    }

    const checkFollowStatus = async () => {
      try {
        const response = await buyerApi.getWatchlist();
        const items = Array.isArray(response?.data?.items) ? response.data.items : [];

        const targetEntityId = String(resolvedTargetId || "").toLowerCase();
        const targetSlug = String(isShop ? (shopEntity.slug || shopEntity.shop_slug) : (providerEntity.slug || "")).toLowerCase();

        const match = items.some((item: { item_id?: string; id?: string }) => {
          const itemId = String(item.item_id || item.id || "").toLowerCase();
          return (targetEntityId && itemId === targetEntityId) || (targetSlug && itemId === targetSlug);
        });

        if (isSubscribed) {
          setIsFollowing(match);
        }
      } catch {
        // Silently handle
      }
    };

    void checkFollowStatus();

    return () => {
      isSubscribed = false;
    };
  }, [resolvedTargetId, isShop, shopEntity.slug, shopEntity.shop_slug, providerEntity.slug]);

  const ensureAuthenticated = (actionName = "continue") => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || backHref || (isShop ? "/shops" : "/providers");
    setAuthNotice(`Please login to ${actionName}.`);
    setRedirectAfterLogin(redirectPath);
    router.push(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    return false;
  };

  const handleFollowAction = async () => {
    setActionFeedback("");

    if (!ensureAuthenticated(isShop ? "follow this shop" : "follow this provider")) {
      return;
    }

    if (!resolvedTargetId) {
      setActionFeedbackVariant("error");
      setActionFeedback("Unable to determine profile identifier.");
      return;
    }

    setIsFollowBusy(true);

    try {
      if (isFollowing) {
        await buyerApi.removeWatchlistItem(resolvedTargetId);
        setIsFollowing(false);
        setActionFeedbackVariant("success");
        setActionFeedback(`You have unfollowed ${name}.`);
      } else {
        await buyerApi.addWatchlistItem({
          item_type: isShop ? "shop" : "provider",
          item_id: resolvedTargetId,
          order_item_name: name,
          order_item_thumbnail: logoImage || bannerImage || undefined,
        });
        setIsFollowing(true);
        setActionFeedbackVariant("success");
        setActionFeedback(`You are now following ${name}!`);
      }
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to update follow status.";
      setActionFeedbackVariant("error");
      setActionFeedback(message);
    } finally {
      setIsFollowBusy(false);
    }
  };

  const handleContactAction = () => {
    setActionFeedback("");

    if (!ensureAuthenticated(isShop ? "contact this seller" : "contact this provider")) {
      return;
    }

    const receiverId = (seller_id || entity.id || "").trim().toUpperCase();

    if (!receiverId) {
      setActionFeedbackVariant("error");
      setActionFeedback("Seller identity is unavailable for direct chat.");
      return;
    }

    const contextId = entity.id || (isShop ? shopEntity.shop_id : providerEntity.provider_id) || "";
    const contextUrl = isShop
      ? `/shop/${shopEntity.slug || shopEntity.shop_slug || entity.id || ""}`
      : `/providers/${providerEntity.slug || entity.id || ""}`;

    const params = new URLSearchParams({
      receiverId,
      receiver_id: receiverId,
      contextType: isShop ? "shop" : "provider",
      context_type: isShop ? "shop" : "provider",
      contextId,
      context_id: contextId,
      contextTitle: name || "",
      context_title: name || "",
      contextSubtitle: tagline || description || "",
      contextImage: logoImage || bannerImage || "",
      contextUrl,
    });

    router.push(`/messages?${params.toString()}`);
  };

  const handleShareAction = async () => {
    setActionFeedback("");

    if (!ensureAuthenticated("share this profile")) {
      return;
    }

    setIsShareBusy(true);

    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    const shareTitle = name || (isShop ? "Shop Profile" : "Service Provider Profile");
    const shareText = tagline || `Check out ${shareTitle} on Open Trade`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        setActionFeedbackVariant("success");
        setActionFeedback("Profile shared successfully!");
        setIsShareBusy(false);
        return;
      } catch (err: unknown) {
        if (err && typeof err === "object" && "name" in err && (err as { name: string }).name === "AbortError") {
          setIsShareBusy(false);
          return;
        }
      }
    }

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else if (typeof document !== "undefined") {
        const textArea = document.createElement("textarea");
        textArea.value = shareUrl;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setActionFeedbackVariant("success");
      setActionFeedback("Profile link copied to clipboard!");
    } catch {
      setActionFeedbackVariant("error");
      setActionFeedback("Failed to copy link to clipboard.");
    } finally {
      setIsShareBusy(false);
    }
  };

  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-slate-900 text-white">
      {/* ── Background Banner Image covering all sections ── */}
      <div className="absolute inset-0">
        <Image
          src={bannerImage}
          alt={`${name} banner`}
          fill
          className="object-cover"
          sizes="100vw"
          unoptimized={shouldUnoptimizeImage(bannerImage)}
          priority
        />
      </div>

      {/* ── Subtle Transparent Dark Overlay across entire banner ── */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/20 to-black/35" />

      {/* ── Upper Hero Section ── */}
      <div className="relative z-10">
        <div className="mx-auto h-full w-full max-w-[1920px] px-4 py-5 sm:px-5 sm:py-6 lg:px-6 lg:py-7 xl:px-7">
          <div className="grid h-full grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)_minmax(0,200px)] lg:gap-5">
            <div className="flex flex-col justify-end gap-3.5 lg:gap-5">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/30 bg-transparent px-3 py-1.5 text-xs font-semibold text-white drop-shadow-sm">
                <AppIcon name={`fa-solid ${isShop ? "fa-store" : "fa-user-tie"}`} />
                {isShop ? "Shop" : "Service Provider"} Profile
              </div>

              <div className="flex items-start gap-3.5 sm:gap-4">
                <div className="relative h-16 w-16 flex-none overflow-hidden rounded-2xl border border-white/40 bg-transparent shadow-lg sm:h-20 sm:w-20 lg:h-20 lg:w-20">
                  {logoImage ? (
                    <Image src={logoImage} alt={`${name} logo`} fill className="object-cover" sizes="96px" unoptimized={shouldUnoptimizeImage(logoImage)} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xl font-bold text-white drop-shadow-sm lg:text-2xl">{initials}</div>
                  )}
                </div>

                <div className="min-w-0 max-w-4xl">
                  <h1 className="text-2xl font-bold leading-tight drop-shadow-md sm:text-3xl lg:text-4xl xl:text-[2.75rem]">{name}</h1>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/70 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 drop-shadow-sm">
                        <AppIcon name="circle-check" />
                        {verificationLevel.toUpperCase()}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 rounded-full border border-white/35 bg-transparent px-2.5 py-1 text-[11px] font-medium text-white drop-shadow-sm">
                      <AppIcon name="star" className="text-yellow-300" />
                      {rating.toFixed(1)} ({reviewsCount} {reviewsCount === 1 ? "review" : "reviews"})
                    </span>
                  </div>

                  <p className="mt-2.5 max-w-3xl text-sm font-medium text-slate-100 drop-shadow-sm sm:text-base lg:text-base">{tagline}</p>
                  <p className="mt-2 max-w-3xl line-clamp-2 text-xs text-slate-200 drop-shadow-sm sm:text-sm">{description}</p>
                </div>
              </div>

              <div className="mt-1 flex w-fit items-center gap-3 rounded-2xl border border-white/20 bg-transparent p-2.5 pr-5 shadow-sm transition-all duration-200 hover:border-white/40 hover:bg-white/5">
                <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-full border-2 border-white/60 bg-transparent shadow-md">
                  {ownerAvatar ? (
                    <Image
                      src={ownerAvatar}
                      alt={`${ownerName} portrait`}
                      fill
                      className="object-cover"
                      sizes="44px"
                      unoptimized={shouldUnoptimizeImage(ownerAvatar)}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-white/10 text-xs font-bold text-white tracking-wider">
                      {ownerInitials}
                    </div>
                  )}
                </div>
                <div className="min-w-0 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white drop-shadow-sm truncate">{ownerName}</span>
                    <span className="inline-flex items-center rounded-md border border-white/25 bg-transparent px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      {isShop ? "Shop Owner" : "Service Provider"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-200 drop-shadow-sm capitalize truncate">
                    {ownerRole.replace(/_/g, " ")}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-white/20 bg-transparent p-4 shadow-sm sm:p-5">
              <div className="rounded-2xl border border-white/15 bg-transparent p-4 space-y-3 text-xs text-slate-200 sm:p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 drop-shadow-xs">
                  {isShop ? "Store Information" : "Service Provider Details"}
                </div>
                <div className="flex items-start gap-2.5">
                  <AppIcon name="location-dot" className="mt-0.5 w-4 text-center text-primary" />
                  <span className="font-medium text-slate-100 drop-shadow-xs">{locationLabel || "Location available on profile"}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <AppIcon name="clock" className="mt-0.5 w-4 text-center text-primary" />
                  <span className="text-slate-200 drop-shadow-xs">{responseLabel}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <AppIcon name="calendar-check" className="mt-0.5 w-4 text-center text-primary" />
                  <span className="text-slate-200 drop-shadow-xs">{availabilityLabel}</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleFollowAction}
                  disabled={isFollowBusy}
                  title={isFollowing ? "Click to unfollow" : (isShop ? "Follow shop" : "Follow provider")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all duration-200 shadow-sm disabled:opacity-75 disabled:cursor-wait ${
                    isFollowing
                      ? "border-emerald-400/80 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                      : "border-primary/80 bg-primary/20 text-primary hover:bg-primary/30"
                  }`}
                >
                  {isFollowBusy ? (
                    <AppIcon name="circle-notch" spin className="text-xs" />
                  ) : isFollowing ? (
                    <AppIcon name="check" className="text-xs" />
                  ) : (
                    <AppIcon name="heart" className="text-xs" />
                  )}
                  {isFollowBusy
                    ? (isFollowing ? "Unfollowing..." : "Following...")
                    : isFollowing
                      ? "Following"
                      : (isShop ? "Follow shop" : "Follow provider")}
                </button>

                <button
                  type="button"
                  onClick={handleContactAction}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-transparent px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-white/15 shadow-sm"
                >
                  <AppIcon name="comment-dots" className="text-xs" />
                  {isShop ? "Contact Seller" : "Contact Provider"}
                </button>

                <button
                  type="button"
                  onClick={handleShareAction}
                  disabled={isShareBusy}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-transparent px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-white/15 sm:col-span-2 shadow-sm disabled:opacity-75"
                >
                  {isShareBusy ? (
                    <AppIcon name="circle-notch" spin className="text-xs" />
                  ) : (
                    <AppIcon name="share-nodes" className="text-xs" />
                  )}
                  Share
                </button>
              </div>

              {actionFeedback && (
                <div className="mt-3">
                  <ResponseAlert message={actionFeedback} variant={actionFeedbackVariant} />
                </div>
              )}
            </div>

            <div className="hidden w-full max-w-[200px] lg:block lg:justify-self-end">
              <div className="rounded-2xl border border-white/20 bg-transparent p-2.5 shadow-sm">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-300 drop-shadow-xs">Gallery</p>
                {galleryImages.length > 0 ? (
                  <div className="hide-scrollbar max-h-[360px] space-y-2 overflow-y-auto pr-0.5">
                    {galleryImages.map((image, index) => (
                      <div key={`${image}-${index}`} className="overflow-hidden rounded-xl border border-white/15 bg-transparent">
                        <div className="relative aspect-[4/3] w-full">
                          <Image
                            src={image}
                            alt={`${name} gallery ${index + 1}`}
                            fill
                            className="object-cover"
                            sizes="200px"
                            unoptimized={shouldUnoptimizeImage(image)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-slate-300">Gallery images are not available right now.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom Section (Navigation, Categories, Highlights) with FULL TRANSPARENCY allowing background to show through completely ── */}
      <div className="relative z-10 border-t border-white/10 bg-transparent">
        <div className="mx-auto w-full max-w-[1920px] space-y-2.5 px-4 py-3 sm:px-5 sm:py-3.5 lg:px-6 lg:py-4 xl:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-transparent px-3 py-2 sm:px-4">
            <Link
              href={backHref}
              onClick={(e) => {
                if (onBackToBrowse) {
                  e.preventDefault();
                  onBackToBrowse();
                }
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-transparent px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-white/15"
            >
              <AppIcon name="arrow-left" />
              Back to {isShop ? "shops" : "providers"}
            </Link>

            <span className="rounded-full border border-white/20 bg-transparent px-3 py-1 text-[11px] font-medium text-slate-200">
              {isShop ? "Trusted storefront profile" : "Professional provider profile"}
            </span>
          </div>

          <div className="space-y-3">
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-transparent p-3.5 shadow-xs">
                <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-300 drop-shadow-xs">
                  <AppIcon name="layer-group" className="text-primary text-[10px]" />
                  Categories
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
                  {categories.map((category) => (
                    <span key={category} className="whitespace-nowrap rounded-full border border-white/30 bg-transparent px-3 py-1 text-xs font-medium text-white shadow-xs transition hover:bg-white/15">
                      {category}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-transparent p-3.5 shadow-xs">
                <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-300 drop-shadow-xs">
                  <AppIcon name="star" className="text-amber-400 text-[10px]" />
                  Highlights
                </p>
                <div className="flex flex-wrap gap-2">
                  {tags.length > 0 ? (
                    tags.map((tag) => (
                      <span key={tag} className="rounded-full border border-white/25 bg-transparent px-2.5 py-1 text-[11px] font-medium text-slate-100 shadow-xs transition hover:bg-white/15">
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-300">No tags available</span>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-transparent p-3.5 shadow-xs lg:hidden">
              <p className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-300 drop-shadow-xs">
                <AppIcon name="images" className="text-cyan-400 text-[10px]" />
                Gallery
              </p>
              {galleryImages.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {galleryImages.map((image, index) => (
                    <div key={`${image}-${index}`} className="overflow-hidden rounded-xl border border-white/15 bg-transparent shadow-xs">
                      <div className="relative aspect-[4/3] w-full">
                        <Image
                          src={image}
                          alt={`${name} gallery ${index + 1}`}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          unoptimized={shouldUnoptimizeImage(image)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-slate-300">Gallery images are not available right now.</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default IndividualShopProviderBanner;

