import type { Metadata } from "next";
import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllServices } from "@/lib/serviceData";
import { getAllProviders } from "@/lib/providerData";
import { getAllShops } from "@/lib/shopData";
import { getAllProducts } from "@/lib/productData";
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
  const [services, providers, shops, products] = await Promise.all([
    getAllServices(),
    getAllProviders(),
    getAllShops(),
    getAllProducts(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Services", url: "/services" },
  ]);

  return (
    <>
      <JsonLd id="ld-services-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        servicesData={services}
        providersData={providers}
        shopsData={shops}
        productsData={products}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
