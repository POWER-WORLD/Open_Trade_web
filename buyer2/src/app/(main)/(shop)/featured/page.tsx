import type { Metadata } from "next";
import { FeaturedShell } from "@/components/layout/featured/FeaturedShell";
import { getAllProducts } from "@/lib/productData";
import { getAllProviders } from "@/lib/providerData";
import { getAllServices } from "@/lib/serviceData";
import { getAllShops } from "@/lib/shopData";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildBreadcrumbSchema } from "@/config/site";

export const metadata: Metadata = {
  title: "Featured Stores & Merchant Spotlights",
  description:
    "Check out top-rated stores, premier service agencies, and curated merchandise featured exclusively on OpenedTrade.",
  alternates: {
    canonical: `${SITE_CONFIG.canonicalUrl}/featured`,
    languages: {
      "en-US": `${SITE_CONFIG.canonicalUrl}/featured`,
      "en-IN": `${SITE_CONFIG.alternateUrl}/featured`,
    },
  },
  openGraph: {
    title: "Featured Stores & Merchant Spotlights | OpenedTrade",
    description:
      "Check out top-rated stores, premier service agencies, and curated merchandise featured exclusively on OpenedTrade.",
    url: `${SITE_CONFIG.canonicalUrl}/featured`,
    siteName: SITE_CONFIG.name,
    images: [{ url: SITE_CONFIG.images.heroBanner, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Featured Stores & Merchant Spotlights | OpenedTrade",
    description:
      "Check out top-rated stores, premier service agencies, and curated merchandise featured exclusively on OpenedTrade.",
    site: SITE_CONFIG.social.twitterHandle,
  },
};

export default async function FeaturedPage() {
  const [shops, products, providers, services] = await Promise.all([
    getAllShops(),
    getAllProducts(),
    getAllProviders(),
    getAllServices(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Featured", url: "/featured" },
  ]);

  return (
    <>
      <JsonLd id="ld-featured-breadcrumb" data={breadcrumbSchema} />
      <FeaturedShell
        shopsData={shops}
        productsData={products}
        providersData={providers}
        servicesData={services}
      />
    </>
  );
}
