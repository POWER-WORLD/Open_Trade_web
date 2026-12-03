"use client";

import { memo, useMemo } from "react";

import {
  DEFAULT_SIDEBAR_LOGO_FALLBACK,
  SidebarIdentityCard,
  SidebarInfoCard,
  SidebarPartnerExpertiseCard,
  SidebarPoliciesCard,
  SidebarSocialLinksCard,
} from "@/components/layout/sidebar/SidebarProfileCards";
import { AppIcon } from "@/components/ui/AppIcon";
import { shouldRenderInSidebar } from "@/features/home/constants/detailFieldMap";
import type { ShopData } from "@/types/shop";

type IndividualShopSidebarProps = {
  shop: ShopData;
};

export const IndividualShopSidebar = memo(function IndividualShopSidebar({
  shop,
}: IndividualShopSidebarProps) {
  const shopSocial = (
    shop as ShopData & {
      social?: { website?: string; instagram?: string; facebook?: string };
    }
  ).social;

  const socialLinks = useMemo(
    () => [
      { key: "website", icon: "fa-solid fa-globe", href: shopSocial?.website, label: "Website" },
      { key: "instagram", icon: "fa-brands fa-instagram", href: shopSocial?.instagram, label: "Instagram" },
      { key: "facebook", icon: "fa-brands fa-facebook", href: shopSocial?.facebook, label: "Facebook" },
    ],
    [shopSocial?.facebook, shopSocial?.instagram, shopSocial?.website],
  );

  const sellerFullName = shop.seller_full_name || "Store Owner";
  const years = Number(shop.seller?.experienceYears || 0);

  return (
    <aside className="w-full min-w-0 space-y-3">
      {shouldRenderInSidebar("identity") ? (
        <SidebarIdentityCard
          name={shop.shop_name}
          subtitle={shop.tagline}
          logoSrc={shop.shop_logo_url || DEFAULT_SIDEBAR_LOGO_FALLBACK}
        />
      ) : null}

      <SidebarInfoCard title="Contact">
        <ul className="space-y-1.5 text-xs text-slate-600">
          {shop.contact?.email ? (
            <li className="flex items-start gap-2">
              <AppIcon name="envelope" className="mt-0.5 text-slate-400" aria-hidden="true" />
              <span className="break-all">{shop.contact.email}</span>
            </li>
          ) : null}
          {shop.contact?.phone ? (
            <li className="flex items-start gap-2">
              <AppIcon name="phone" className="mt-0.5 text-slate-400" aria-hidden="true" />
              <span>{shop.contact.phone}</span>
            </li>
          ) : null}
          {shop.shop_address ? (
            <li className="flex items-start gap-2">
              <AppIcon name="location-dot" className="mt-0.5 text-slate-400" aria-hidden="true" />
              <span>{shop.shop_address}</span>
            </li>
          ) : null}
          <li className="flex items-start gap-2">
            <AppIcon name="clock" className="mt-0.5 text-slate-400" aria-hidden="true" />
            <span>{shop.contact?.hours || "Mon-Sat 09:00-18:00"}</span>
          </li>
          {(shop.contact?.supportChannels?.length ?? 0) > 0 ? (
            <li className="flex items-start gap-2">
              <AppIcon name="headset" className="mt-0.5 text-slate-400" aria-hidden="true" />
              <span>{shop.contact?.supportChannels?.join(", ")}</span>
            </li>
          ) : null}
        </ul>
      </SidebarInfoCard>

      {shop.business ? (
        <SidebarInfoCard title="Business Details">
          <div className="space-y-1 text-xs text-slate-600">
            {shop.business.registration ? (
              <p><span className="font-medium text-slate-800">Registration:</span> {shop.business.registration}</p>
            ) : null}
            {shop.business.taxId ? (
              <p><span className="font-medium text-slate-800">Tax ID:</span> {shop.business.taxId}</p>
            ) : null}
            {shop.business.type ? (
              <p><span className="font-medium text-slate-800">Type:</span> {shop.business.type}</p>
            ) : null}
            {shop.business.established ? (
              <p><span className="font-medium text-slate-800">Established:</span> {shop.business.established}</p>
            ) : null}
            {(shop.business.certifications?.length ?? 0) > 0 ? (
              <p><span className="font-medium text-slate-800">Certifications:</span> {shop.business.certifications?.join(", ")}</p>
            ) : null}
          </div>
        </SidebarInfoCard>
      ) : null}

      {shop.delivery ? (
        <SidebarInfoCard title="Operating & Delivery">
          <div className="space-y-1 text-xs text-slate-600">
            <p><span className="font-medium text-slate-800">Delivery:</span> {shop.delivery.deliveryType?.join(", ") || "Standard"}</p>
            <p><span className="font-medium text-slate-800">International:</span> {shop.delivery.internationalShipping ? "Yes" : "No"}</p>
            <p><span className="font-medium text-slate-800">Cash on Delivery:</span> {shop.delivery.cashOnDelivery ? "Available" : "Unavailable"}</p>
          </div>
        </SidebarInfoCard>
      ) : null}

      {shop.policies ? (
        <SidebarPoliciesCard
          policies={[
            { label: "Returns", value: shop.policies.returnPolicy },
            { label: "Shipping", value: shop.policies.shippingPolicy },
            { label: "Cancellation", value: shop.policies.cancellationPolicy },
            { label: "Warranty", value: shop.policies.warrantyPolicy },
          ]}
        />
      ) : null}

      <SidebarSocialLinksCard links={socialLinks} />

      <SidebarPartnerExpertiseCard
        title="Seller Expertise"
        name={sellerFullName}
        avatarSrc={shop.seller_profile_image || ""}
        summary={years > 0 ? `${years}+ years in marketplace operations` : "Verified marketplace store"}
      />
    </aside>
  );
});
