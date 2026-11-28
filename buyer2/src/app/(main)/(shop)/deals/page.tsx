import type { Metadata } from "next";
import { DealsShell } from "@/components/layout/deals/DealsShell";
import { getProductsPage } from "@/lib/productData";
import { getServicesPage } from "@/lib/serviceData";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildBreadcrumbSchema } from "@/config/site";

export const metadata: Metadata = {
  title: "Hot Deals & Limited-Time Discounts",
  description:
    "Discover the best deals, massive discounts, and flash sales on trending products and services on OpenedTrade.",
  alternates: {
    canonical: `${SITE_CONFIG.canonicalUrl}/deals`,
    languages: {
      "en-US": `${SITE_CONFIG.canonicalUrl}/deals`,
      "en-IN": `${SITE_CONFIG.alternateUrl}/deals`,
    },
  },
  openGraph: {
    title: "Hot Deals & Limited-Time Discounts | OpenedTrade",
    description:
      "Discover the best deals, massive discounts, and flash sales on trending products and services on OpenedTrade.",
    url: `${SITE_CONFIG.canonicalUrl}/deals`,
    siteName: SITE_CONFIG.name,
    images: [{ url: SITE_CONFIG.images.dealsBanner, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hot Deals & Limited-Time Discounts | OpenedTrade",
    description:
      "Discover the best deals, massive discounts, and flash sales on trending products and services on OpenedTrade.",
    site: SITE_CONFIG.social.twitterHandle,
  },
};

export default async function DealsPage() {
  const [productsPage, servicesPage] = await Promise.all([
    getProductsPage({ limit: 48, compact: true }),
    getServicesPage({ limit: 48, compact: true }),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Deals", url: "/deals" },
  ]);

  return (
    <>
      <JsonLd id="ld-deals-breadcrumb" data={breadcrumbSchema} />
      <DealsShell productsData={productsPage.items} servicesData={servicesPage.items} />
    </>
  );
}
