import type { Metadata } from "next";
import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllShops } from "@/lib/shopData";
import { getAllProducts } from "@/lib/productData";
import { getAllServices } from "@/lib/serviceData";
import { getAllProviders } from "@/lib/providerData";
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
  const [shops, products, services, providers] = await Promise.all([
    getAllShops(),
    getAllProducts(),
    getAllServices(),
    getAllProviders(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Shops", url: "/shops" },
  ]);

  return (
    <>
      <JsonLd id="ld-shops-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        shopsData={shops}
        productsData={products}
        servicesData={services}
        providersData={providers}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
