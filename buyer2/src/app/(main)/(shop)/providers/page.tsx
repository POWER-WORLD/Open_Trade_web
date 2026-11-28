import type { Metadata } from "next";
import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getProvidersPage } from "@/lib/providerData";
import { getServicesPage } from "@/lib/serviceData";
import { fetchPlatformCmsMetrics } from "@/utils/cmsMetrics";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildBreadcrumbSchema } from "@/config/site";

export const metadata: Metadata = {
  title: "Service Providers & Agencies Directory",
  description:
    "Find verified service providers, freelancers, and commercial agencies on OpenedTrade. Compare expertise, customer ratings, and book reliable services directly.",
  alternates: {
    canonical: `${SITE_CONFIG.canonicalUrl}/providers`,
    languages: {
      "en-US": `${SITE_CONFIG.canonicalUrl}/providers`,
      "en-IN": `${SITE_CONFIG.alternateUrl}/providers`,
    },
  },
  openGraph: {
    title: "Service Providers & Agencies Directory | OpenedTrade",
    description:
      "Find verified service providers, freelancers, and commercial agencies on OpenedTrade.",
    url: `${SITE_CONFIG.canonicalUrl}/providers`,
    siteName: SITE_CONFIG.name,
    images: [{ url: SITE_CONFIG.images.heroBanner, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Service Providers & Agencies Directory | OpenedTrade",
    description:
      "Find verified service providers, freelancers, and commercial agencies on OpenedTrade.",
    site: SITE_CONFIG.social.twitterHandle,
  },
};

export default async function ProvidersPage() {
  const [providersPage, servicesPage, metrics] = await Promise.all([
    getProvidersPage({ limit: 48, compact: true }),
    getServicesPage({ limit: 100, compact: true }),
    fetchPlatformCmsMetrics(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Providers", url: "/providers" },
  ]);

  return (
    <>
      <JsonLd id="ld-providers-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        providersData={providersPage.items}
        servicesData={servicesPage.items}
        storesCount={metrics.verifiedMerchants}
        productsCount={metrics.liveProducts}
        servicesCount={servicesPage.total || metrics.topServices}
        averageRating={metrics.platformRating}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
