import type { Metadata } from "next";
import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getServicesPage } from "@/lib/serviceData";
import { getProvidersPage } from "@/lib/providerData";
import { fetchPlatformCmsMetrics } from "@/utils/cmsMetrics";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildBreadcrumbSchema } from "@/config/site";

export const metadata: Metadata = {
  title: "Professional Services & Expert Freelancers",
  description:
    "Hire trusted professionals, skilled trades, and freelance experts across India on OpenedTrade. Transparent pricing, direct messaging, and verified service reviews.",
  alternates: {
    canonical: `${SITE_CONFIG.canonicalUrl}/services`,
    languages: {
      "en-US": `${SITE_CONFIG.canonicalUrl}/services`,
      "en-IN": `${SITE_CONFIG.alternateUrl}/services`,
    },
  },
  openGraph: {
    title: "Professional Services & Expert Freelancers | OpenedTrade",
    description:
      "Hire trusted professionals, skilled trades, and freelance experts across India on OpenedTrade.",
    url: `${SITE_CONFIG.canonicalUrl}/services`,
    siteName: SITE_CONFIG.name,
    images: [{ url: SITE_CONFIG.images.heroBanner, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Professional Services & Expert Freelancers | OpenedTrade",
    description:
      "Hire trusted professionals, skilled trades, and freelance experts across India on OpenedTrade.",
    site: SITE_CONFIG.social.twitterHandle,
  },
};

export default async function ServicesPage() {
  const [servicesPage, providersPage, metrics] = await Promise.all([
    getServicesPage({ limit: 48, compact: true }),
    getProvidersPage({ limit: 100, compact: true }),
    fetchPlatformCmsMetrics(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
  ]);

  return (
    <>
      <JsonLd id="ld-services-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        servicesData={servicesPage.items}
        providersData={providersPage.items}
        storesCount={metrics.verifiedMerchants}
        productsCount={metrics.liveProducts}
        servicesCount={servicesPage.total || metrics.topServices || servicesPage.items.length}
        averageRating={metrics.platformRating}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
