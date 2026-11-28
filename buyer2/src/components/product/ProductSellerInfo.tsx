"use client";

import Image from "next/image";
import Link from "next/link";
import { memo } from "react";
import type { ShopData } from "@/types/shop";
import { shouldUnoptimizeImage } from "@/utils/imageSource";
import { AppIcon } from "@/components/ui/AppIcon";

type ProductSellerInfoProps = {
  shop?: ShopData;
  brand?: string;
};

export const ProductSellerInfo = memo(function ProductSellerInfo({ shop, brand = "Authorized Merchant" }: ProductSellerInfoProps) {
  if (!shop) {
    return (
      <section
        aria-label="Merchant details"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <AppIcon name="store" className="text-base" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Sold & Fulfilled by {brand}</h3>
            <p className="text-xs text-slate-500">Verified platform supplier partner.</p>
          </div>
        </div>
      </section>
    );
  }

  const sellerName = shop.shop_name || shop.name || brand;
  const sellerRating = typeof shop.rating === "number" && !Number.isNaN(shop.rating) && shop.rating >= 0
    ? shop.rating
    : (shop.rating !== undefined && shop.rating !== null && !Number.isNaN(Number(shop.rating)) ? Number(shop.rating) : 0);
  const responseRate = typeof shop.stats?.responseRate === "number" && !Number.isNaN(shop.stats.responseRate) && shop.stats.responseRate >= 0
    ? shop.stats.responseRate
    : 0;
  const isVerified = Boolean(shop.isVerified);
  const shopHref = `/shop/${encodeURIComponent(shop.shop_slug || shop.shop_id || shop.slug || "")}`;
  const avatarUrl = shop.shop_logo_url || shop.media?.logoImage || shop.seller_profile_image;

  return (
    <section
      aria-label="Merchant and fulfillment details"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          {avatarUrl ? (
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <Image
                src={avatarUrl}
                alt={sellerName}
                fill
                sizes="48px"
                className="object-cover"
                unoptimized={shouldUnoptimizeImage(avatarUrl)}
                loading="lazy"
              />
            </div>
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white shadow-xs">
              {sellerName.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-base font-bold text-slate-900">{sellerName}</h3>
              {isVerified && (
                <span
                  title="Verified Merchant"
                  className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200"
                >
                  <AppIcon name="circle-check" className="text-[9px]" />
                  Verified
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {shop.tagline || "Official registered merchant partner"}
            </p>
          </div>
        </div>

        <Link
          href={shopHref}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <AppIcon name="store" className="text-xs" />
          <span>Visit Storefront</span>
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Merchant Rating</p>
          <p className="mt-0.5 text-sm font-extrabold text-slate-900">
            <AppIcon name="star" className="text-amber-500 text-[11px] mr-1" />
            {sellerRating > 0 ? sellerRating.toFixed(1) : "0.0"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Response Rate</p>
          <p className="mt-0.5 text-sm font-extrabold text-emerald-700">
            {responseRate !== null ? `${responseRate}%` : "—"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-center">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Quality Level</p>
          <p className="mt-0.5 text-xs font-bold text-slate-800 truncate">
            {shop.verificationLevel || (isVerified ? "Verified Merchant" : "Standard Partner")}
          </p>
        </div>
      </div>
    </section>
  );
});

ProductSellerInfo.displayName = "ProductSellerInfo";
