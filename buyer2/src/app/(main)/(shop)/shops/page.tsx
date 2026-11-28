import type { Metadata } from "next";
import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getShopsPage } from "@/lib/shopData";
import { fetchPlatformCmsMetrics } from "@/utils/cmsMetrics";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildBreadcrumbSchema } from "@/config/site";

export const metadata: Metadata = {
  title: "Verified Merchant Shops & Brand Outlets",
  description:
    "Explore verified sellers, official brand stores, and boutique shops across India on OpenedTrade. Connect directly, order authentic merchandise, and track shipments.",
  alternates: {
    canonical: `${SITE_CONFIG.canonicalUrl}/shops`,
    languages: {
      "en-US": `${SITE_CONFIG.canonicalUrl}/shops`,
      "en-IN": `${SITE_CONFIG.alternateUrl}/shops`,
    },
  },
  openGraph: {
    title: "Verified Merchant Shops & Brand Outlets | OpenedTrade",
    description:
      "Explore verified sellers, official brand stores, and boutique shops across India on OpenedTrade.",
    url: `${SITE_CONFIG.canonicalUrl}/shops`,
    siteName: SITE_CONFIG.name,
    images: [{ url: SITE_CONFIG.images.heroBanner, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Verified Merchant Shops & Brand Outlets | OpenedTrade",
    description:
      "Explore verified sellers, official brand stores, and boutique shops across India on OpenedTrade.",
    site: SITE_CONFIG.social.twitterHandle,
  },
};

export default async function ShopsPage() {
  const [shopsPage, metrics] = await Promise.all([
    getShopsPage({ limit: 48, compact: true }),
    fetchPlatformCmsMetrics(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Shops", url: "/shops" },
  ]);

  return (
    <>
      <JsonLd id="ld-shops-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        shopsData={shopsPage.items}
        storesCount={shopsPage.total || metrics.verifiedMerchants || shopsPage.items.length}
        productsCount={metrics.liveProducts}
        servicesCount={metrics.topServices}
        averageRating={metrics.platformRating}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
