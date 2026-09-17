"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { isAuthenticated, setAuthNotice, setRedirectAfterLogin } from "@/services/auth";
import type { ServiceProviderData } from "@/types/provider";
import type { ShopData } from "@/types/shop";
import { normalizeImageList, normalizeImageSource } from "@/utils/imageSource";

type IndividualShopProviderBannerProps = {
  viewMode?: "shopDetail" | "providerDetail";
  entity: ShopData | ServiceProviderData;
  backHref: string;
  onBackToBrowse?: () => void;
};

const fallbackBanner = "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=1600&q=80";
const formatNumber = (value: number | undefined) => (typeof value === "number" ? value.toLocaleString() : "N/A");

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
  const inferredIsShop = isShopEntity(entity);
  const isShop = viewMode ? viewMode === "shopDetail" : inferredIsShop;
  const providerEntity = entity as ProviderExtras;
  const shopEntity = entity as ShopData;

  const name = entity.name;
  const initials = getInitials(name);
  const tagline = isShop ? shopEntity.tagline : providerEntity.tagline || entity.description;
  const description = entity.description;
  const bannerImage = normalizeImageSource(isShop ? shopEntity.media.bannerImage : providerEntity.media.bannerImage) || fallbackBanner;
  const logoImage = normalizeImageSource(isShop ? shopEntity.media.logoImage : providerEntity.media.logoImage);
  const galleryImages = normalizeImageList(isShop ? shopEntity.media.gallery : providerEntity.media.gallery).slice(0, 8);
  const rating = Number(isShop ? shopEntity.rating : providerEntity.rating ?? 0);
  const reviewsCount = Number(isShop ? shopEntity.reviewsCount : providerEntity.reviewsCount ?? 0);
  const socialCount = Number(isShop ? shopEntity.followersCount : providerEntity.bookingCount ?? 0);
  const categories = isShop ? shopEntity.categories : providerEntity.categories;
  const tags = isShop ? shopEntity.tags.map((tag) => tag.name) : (providerEntity.tags ?? []).map((tag) => tag.name);
  const rawSellerName = isShop
    ? (shopEntity.seller?.fullName || shopEntity.ownerName || (shopEntity.seller?.name !== name ? shopEntity.seller?.name : "") || shopEntity.seller?.name)
    : (providerEntity.provider?.fullName || providerEntity.ownerName || (providerEntity.provider?.name !== name ? providerEntity.provider?.name : "") || providerEntity.provider?.name);
  const ownerName = rawSellerName && rawSellerName.trim().length > 0
    ? rawSellerName.trim()
    : isShop ? "Shop Owner" : "Service Provider";
  const ownerRole = isShop ? shopEntity.seller.role : providerEntity.provider?.role || providerEntity.categories[0] || "Professional Service";
  const rawOwnerAvatar = normalizeImageSource(
    isShop
      ? (shopEntity.seller?.profilePhotoUrl || shopEntity.seller?.avatar || shopEntity.ownerPhotoUrl)
      : (providerEntity.provider?.profilePhotoUrl || providerEntity.provider?.avatar || providerEntity.ownerPhotoUrl)
  );
  // Owner personal photo must be a personal photo, not the shop logo or cover banner
  const ownerAvatar = (rawOwnerAvatar && rawOwnerAvatar !== logoImage && rawOwnerAvatar !== bannerImage)
    ? rawOwnerAvatar
    : "";
  const isVerified = isShop ? shopEntity.isVerified : Boolean(providerEntity.isVerified);
  const verificationLevel = isShop
    ? shopEntity.verificationLevel
    : providerEntity.verificationLevel || "Verified";

  const primaryStats = isShop
    ? [
        { label: "Products", value: formatNumber(shopEntity.stats.productsCount), icon: "fa-box-open" },
        { label: "Total Sales", value: shopEntity.stats.totalSales, icon: "fa-chart-line" },
        { label: "Years", value: `${shopEntity.stats.yearsInBusiness}+`, icon: "fa-calendar-check" },
        { label: "Followers", value: formatNumber(shopEntity.followersCount), icon: "fa-users" },
      ]
    : [
        { label: "Services", value: formatNumber(providerEntity.stats?.servicesCount), icon: "fa-list-check" },
        { label: "Jobs Done", value: formatNumber(providerEntity.stats?.jobsCompleted), icon: "fa-briefcase" },
        { label: "Experience", value: `${providerEntity.stats?.yearsOfExperience ?? "N/A"}${providerEntity.stats?.yearsOfExperience ? "+ yrs" : ""}`, icon: "fa-award" },
        { label: "Bookings", value: formatNumber(providerEntity.bookingCount), icon: "fa-calendar-days" },
      ];

  const locationLabel = isShop
    ? [shopEntity.contact.city, shopEntity.contact.country].filter(Boolean).join(", ")
    : [providerEntity.contact?.city, providerEntity.contact?.country].filter(Boolean).join(", ") || (providerEntity.serviceAreas ?? []).slice(0, 2).join(", ");

  const responseLabel = isShop
    ? `Avg response ${shopEntity.stats.avgResponseTimeHours}h`
    : providerEntity.stats?.avgResponseTimeHours
      ? `Avg response ${providerEntity.stats.avgResponseTimeHours}h`
      : "Fast response";

  const availabilityLabel = isShop
    ? `${shopEntity.delivery.estimatedDeliveryDays} day delivery window`
    : providerEntity.availability?.workingHours || (providerEntity.availability?.emergencyAvailable ? "Emergency support available" : "Scheduled appointments");
  const ownerInitials = getInitials(ownerName);
  const sellerUserId = isShop
    ? shopEntity.seller.userId || shopEntity.seller.user_id || shopEntity.sellerUserId || ""
    : providerEntity.provider?.userId || providerEntity.provider?.user_id || providerEntity.sellerUserId || "";
  const ensureAuthenticated = () => {
    if (isAuthenticated()) {
      return true;
    }

    const redirectPath = pathname || backHref || "/shops";
    setAuthNotice("Please login to continue");
    setRedirectAfterLogin(redirectPath);
    router.push(`/login?redirectAfterLogin=${encodeURIComponent(redirectPath)}`);
    return false;
  };

  const handleContactAction = () => {
    setActionFeedback("");

    if (!ensureAuthenticated()) {
      return;
    }

    const receiverId = sellerUserId.trim().toUpperCase();

    if (!receiverId) {
      setActionFeedbackVariant("error");
      setActionFeedback("Seller identity is unavailable for direct chat.");
      return;
    }

    const params = new URLSearchParams({
      receiverId,
      contextType: isShop ? "shop" : "provider",
      contextId: entity.id,
      contextTitle: name,
      contextSubtitle: tagline || description,
      contextImage: logoImage || bannerImage,
      contextUrl: isShop ? `/shop/${shopEntity.slug}` : `/providers/${providerEntity.slug}`,
    });

    router.push(`/messages?${params.toString()}`);
  };

  return (
    <section className="relative min-h-[340px] overflow-hidden border-b border-slate-200 bg-slate-900 text-white sm:min-h-[400px] lg:min-h-[440px]">
      <div className="absolute inset-0">
        <div className="relative h-full w-full min-h-[340px] sm:min-h-[400px] lg:min-h-[440px]">
          <Image
            src={bannerImage}
            alt={`${name} banner`}
            fill
            className="object-cover"
            sizes="100vw"
            unoptimized={bannerImage.startsWith("http")}
            priority
          />
        </div>
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-900/78 to-slate-900/35" />
      <div className="absolute -left-20 top-10 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
      <div className="absolute -right-16 bottom-6 h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl" />

      <div className="relative z-10 min-h-[340px] sm:min-h-[400px] lg:min-h-[440px]">
        <div className="mx-auto h-full w-full max-w-[1920px] px-4 py-5 sm:px-5 sm:py-6 lg:px-6 lg:py-7 xl:px-7">
          <div className="grid h-full grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)_minmax(0,200px)] lg:gap-5">
            <div className="flex flex-col justify-end gap-3.5 lg:gap-5">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">
                <i className={`fa-solid ${isShop ? "fa-store" : "fa-user-tie"}`} />
                {isShop ? "Shop" : "Service Provider"} Profile
              </div>

              <div className="flex items-start gap-3.5 sm:gap-4">
                <div className="relative h-16 w-16 flex-none overflow-hidden rounded-2xl border border-white/40 bg-white/20 shadow-lg sm:h-20 sm:w-20 lg:h-20 lg:w-20">
                  {logoImage ? (
                    <Image src={logoImage} alt={`${name} logo`} fill className="object-cover" sizes="96px" unoptimized={logoImage.startsWith("http")} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xl font-bold text-white lg:text-2xl">{initials}</div>
                  )}
                </div>

                <div className="min-w-0 max-w-4xl">
                  <h1 className="text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl xl:text-[2.75rem]">{name}</h1>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                        <i className="fa-solid fa-circle-check" />
                        {verificationLevel.toUpperCase()}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 rounded-full border border-white/35 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white">
                      <i className="fa-solid fa-star text-yellow-300" />
                      {rating.toFixed(1)} ({reviewsCount})
                    </span>

                    <span className="inline-flex items-center gap-1 rounded-full border border-white/35 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white">
                      <i className="fa-solid fa-users" />
                      {isShop ? "Followers" : "Bookings"}: {socialCount.toLocaleString()}
                    </span>
                  </div>

                  <p className="mt-2.5 max-w-3xl text-sm text-slate-100 sm:text-base lg:text-base">{tagline}</p>
                  <p className="mt-2 max-w-3xl line-clamp-2 text-xs text-slate-200 sm:text-sm">{description}</p>
                </div>
              </div>

              <div className="mt-1 flex w-fit items-center gap-3 rounded-2xl border border-white/25 bg-white/10 p-2.5 pr-5 backdrop-blur-md shadow-lg transition-all duration-200 hover:bg-white/15">
                <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-full border-2 border-white/60 bg-gradient-to-tr from-amber-500/30 to-indigo-500/30 shadow-md">
                  {ownerAvatar ? (
                    <Image
                      src={ownerAvatar}
                      alt={`${ownerName} portrait`}
                      fill
                      className="object-cover"
                      sizes="44px"
                      unoptimized={ownerAvatar.startsWith("http")}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-800 text-xs font-bold text-white tracking-wider">
                      {ownerInitials}
                    </div>
                  )}
                </div>
                <div className="min-w-0 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white truncate">{ownerName}</span>
                    <span className="inline-flex items-center rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      {isShop ? "Shop Owner" : "Service Provider"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-200 capitalize truncate">
                    {ownerRole.replace(/_/g, " ")}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/20 bg-slate-900/20 p-3.5 shadow-2xl backdrop-blur-md sm:p-4 lg:p-5">
              <div className="grid grid-cols-2 gap-2 text-sm sm:gap-2.5">
                {primaryStats.map((item) => (
                  <div key={item.label} className="rounded-xl border border-white/15 bg-white/8 p-3">
                    <div className="flex items-center gap-2 text-slate-300">
                      <i className={`fa-solid ${item.icon} text-[11px]`} />
                      <span className="text-[11px] uppercase tracking-wide">{item.label}</span>
                    </div>
                    <div className="mt-1 text-base font-semibold text-white sm:text-lg">{item.value}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-white/12 bg-black/15 p-3 space-y-2 text-xs text-slate-200 sm:p-3.5">
                <div className="flex items-start gap-2">
                  <i className="fa-solid fa-location-dot w-4 text-center text-slate-300" />
                  <span>{locationLabel || "Location available on profile"}</span>
                </div>
                <div className="flex items-start gap-2">
                  <i className="fa-solid fa-clock w-4 text-center text-slate-300" />
                  <span>{responseLabel}</span>
                </div>
                <div className="flex items-start gap-2">
                  <i className="fa-solid fa-calendar-check w-4 text-center text-slate-300" />
                  <span>{availabilityLabel}</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button type="button" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-slate-900 transition-all duration-200 hover:bg-primary-dark">
                  {isShop ? "Follow shop" : "Follow provider"}
                </button>

                <button
                  type="button"
                  onClick={handleContactAction}
                  className="rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-white/20"
                >
                  {isShop ? "Contact Seller" : "Contact Provider"}
                </button>

                <button type="button" className="rounded-xl border border-white/40 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-white/20 sm:col-span-2">
                  Share
                </button>
              </div>

              <ResponseAlert message={actionFeedback} variant={actionFeedbackVariant} />
            </div>

            <div className="hidden w-full max-w-[200px] lg:block lg:justify-self-end">
              <div className="rounded-2xl border border-white/20 bg-slate-900/20 p-2.5 shadow-2xl backdrop-blur-md">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-300">Gallery</p>
                {galleryImages.length > 0 ? (
                  <div className="hide-scrollbar max-h-[360px] space-y-2 overflow-y-auto pr-0.5">
                    {galleryImages.map((image, index) => (
                      <div key={`${image}-${index}`} className="overflow-hidden rounded-xl border border-white/10 bg-slate-900/20">
                        <div className="relative aspect-[4/3] w-full">
                          <Image
                            src={image}
                            alt={`${name} gallery ${index + 1}`}
                            fill
                            className="object-cover"
                            sizes="200px"
                            unoptimized={image.startsWith("http")}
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

      <div className="relative z-10 border-t border-white/15 bg-slate-950/75 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1920px] space-y-2.5 px-4 py-3 sm:px-5 sm:py-3.5 lg:px-6 lg:py-4 xl:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-2.5 py-2 sm:px-3">
            <Link
              href={backHref}
              onClick={onBackToBrowse}
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <i className="fa-solid fa-arrow-left" />
              Back to {isShop ? "shops" : "providers"}
            </Link>

            <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200">
              {isShop ? "Trusted storefront profile" : "Professional provider profile"}
            </span>
          </div>

          <div className="space-y-3">
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-300">Categories</p>
                <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
                  {categories.map((category) => (
                    <span key={category} className="whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white">
                      {category}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-300">Highlights</p>
                <div className="flex flex-wrap gap-2">
                  {tags.length > 0 ? (
                    tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-slate-100/20 px-2.5 py-1 text-[11px] font-medium text-slate-100">
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-300">No tags available</span>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 lg:hidden">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-300">Gallery</p>
              {galleryImages.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {galleryImages.map((image, index) => (
                    <div key={`${image}-${index}`} className="overflow-hidden rounded-xl border border-white/10 bg-slate-900/20">
                      <div className="relative aspect-[4/3] w-full">
                        <Image
                          src={image}
                          alt={`${name} gallery ${index + 1}`}
                          fill
                          className="object-cover"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          unoptimized={image.startsWith("http")}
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

