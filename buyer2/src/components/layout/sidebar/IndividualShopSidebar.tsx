"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useMemo, useState } from "react";

import { shouldRenderInSidebar } from "@/features/home/constants/detailFieldMap";
import type { ShopData } from "@/types/shop";
import { AppIcon } from "@/components/ui/AppIcon";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

type IndividualShopSidebarProps = {
  shop: ShopData;
};

const logoFallback = "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=240&q=80";

export const IndividualShopSidebar = memo(function IndividualShopSidebar({ shop }: IndividualShopSidebarProps) {
  const [showPolicies, setShowPolicies] = useState(false);

  const shopSocial = (shop as ShopData & { social?: { website?: string; instagram?: string; facebook?: string } }).social;

  const socialLinks = useMemo(
    () =>
      [
        { key: "website", icon: "fa-globe", href: shopSocial?.website, label: "Website" },
        { key: "instagram", icon: "fa-instagram", href: shopSocial?.instagram, label: "Instagram" },
        { key: "facebook", icon: "fa-facebook", href: shopSocial?.facebook, label: "Facebook" },
      ].filter((item) => Boolean(item.href)),
    [shopSocial?.facebook, shopSocial?.instagram, shopSocial?.website],
  );

  return (
    <aside className="w-full min-w-0 space-y-3">
      {shouldRenderInSidebar("identity") ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex items-start gap-2.5">
            <div className="relative h-10 w-10 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <Image src={shop.shop_logo_url || logoFallback} alt={shop.shop_name} fill className="object-cover" sizes="48px" unoptimized={shouldUnoptimizeImage(shop.shop_logo_url || logoFallback)} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-xs font-semibold text-slate-900">{shop.shop_name}</h3>
              <p className="line-clamp-1 text-xs text-slate-500">{shop.tagline}</p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Contact</h4>
        <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
          <li className="flex items-start gap-2"><AppIcon name="envelope" className="mt-0.5 text-slate-400" /><span className="break-all">{shop.contact?.email || ''}</span></li>
          <li className="flex items-start gap-2"><AppIcon name="phone" className="mt-0.5 text-slate-400" /><span>{shop.contact?.phone || ''}</span></li>
          <li className="flex items-start gap-2"><AppIcon name="location-dot" className="mt-0.5 text-slate-400" /><span>{shop.shop_address || ''}</span></li>
          <li className="flex items-start gap-2"><AppIcon name="clock" className="mt-0.5 text-slate-400" /><span>{shop.contact?.hours || 'Mon-Sat 09:00-18:00'}</span></li>
          {(shop.contact?.supportChannels?.length ?? 0) > 0 ? (
            <li className="flex items-start gap-2"><AppIcon name="headset" className="mt-0.5 text-slate-400" /><span>{shop.contact?.supportChannels?.join(", ")}</span></li>
          ) : null}
        </ul>
      </section>

      {shop.business ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Business Details</h4>
          <div className="mt-2.5 space-y-1 text-xs text-slate-600">
            {shop.business.registration && <p><span className="font-medium text-slate-800">Registration:</span> {shop.business.registration}</p>}
            {shop.business.taxId && <p><span className="font-medium text-slate-800">Tax ID:</span> {shop.business.taxId}</p>}
            {shop.business.type && <p><span className="font-medium text-slate-800">Type:</span> {shop.business.type}</p>}
            {shop.business.established && <p><span className="font-medium text-slate-800">Established:</span> {shop.business.established}</p>}
            {(shop.business.certifications?.length ?? 0) > 0 ? (
              <p><span className="font-medium text-slate-800">Certifications:</span> {shop.business.certifications?.join(", ")}</p>
            ) : null}
          </div>
        </section>
      ) : null}

      {shop.delivery ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Operating & Delivery</h4>
          <div className="mt-2.5 space-y-1 text-xs text-slate-600">
            <p><span className="font-medium text-slate-800">Delivery:</span> {shop.delivery.deliveryType?.join(", ") || "Standard"}</p>
            <p><span className="font-medium text-slate-800">International:</span> {shop.delivery.internationalShipping ? "Yes" : "No"}</p>
            <p><span className="font-medium text-slate-800">Cash on Delivery:</span> {shop.delivery.cashOnDelivery ? "Available" : "Unavailable"}</p>
          </div>
        </section>
      ) : null}

      {shop.policies ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <button type="button" onClick={() => setShowPolicies((prev) => !prev)} className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-500">
            Policies
            <AppIcon name={`fa-solid fa-chevron-${showPolicies ? "up" : "down"} text-slate-400`} />
          </button>
          {showPolicies ? (
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
              <li><span className="font-medium text-slate-800">Returns:</span> {shop.policies.returnPolicy}</li>
              <li><span className="font-medium text-slate-800">Shipping:</span> {shop.policies.shippingPolicy}</li>
              <li><span className="font-medium text-slate-800">Cancellation:</span> {shop.policies.cancellationPolicy}</li>
              <li><span className="font-medium text-slate-800">Warranty:</span> {shop.policies.warrantyPolicy}</li>
            </ul>
          ) : null}
        </section>
      ) : null}

      {socialLinks.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Social Links</h4>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {socialLinks.map((item) => (
              <Link key={item.key} href={item.href as string} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                <AppIcon name={`fa-brands ${item.icon === "fa-globe" ? "fa-chrome" : item.icon}`} />
                {item.label}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {(() => {
        const sellerFullName = shop.seller_full_name || "Store Owner";
        const sellerAvatar = shop.seller_profile_image || "";
        const hasValidAvatar = Boolean(sellerAvatar && sellerAvatar !== logoFallback);

        return (
          <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Seller Expertise</h4>
            <div className="mt-2.5 flex items-start gap-2.5">
              <div className="relative h-9 w-9 flex-shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                {hasValidAvatar ? (
                  <Image src={sellerAvatar} alt={sellerFullName} fill className="object-cover" sizes="40px" unoptimized={shouldUnoptimizeImage(sellerAvatar)} />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-800 text-[11px] font-bold text-white">
                    {sellerFullName.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="text-xs text-slate-600">
                <p className="font-medium text-slate-800 text-[11px]">{sellerFullName}</p>
                <p>
                  {Number(shop.seller?.experienceYears || 0) > 0
                    ? `${shop.seller?.experienceYears}+ years in marketplace operations`
                    : "Verified marketplace store"}
                </p>
              </div>
            </div>
          </section>
        );
      })()}
    </aside>
  );
});
