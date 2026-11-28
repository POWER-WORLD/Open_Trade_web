import type { Metadata } from "next";
import { NewThingsShell } from "@/components/layout/new/NewThingsShell";
import { getProductsPage } from "@/lib/productData";
import { getServicesPage } from "@/lib/serviceData";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildBreadcrumbSchema } from "@/config/site";

export const metadata: Metadata = {
  title: "New Arrivals & Latest Listings",
  description:
    "Discover the freshest product drops, new store launches, and newly added service specialists on OpenedTrade.",
  alternates: {
    canonical: `${SITE_CONFIG.canonicalUrl}/new`,
    languages: {
      "en-US": `${SITE_CONFIG.canonicalUrl}/new`,
      "en-IN": `${SITE_CONFIG.alternateUrl}/new`,
    },
  },
  openGraph: {
    title: "New Arrivals & Latest Listings | OpenedTrade",
    description:
      "Discover the freshest product drops, new store launches, and newly added service specialists on OpenedTrade.",
    url: `${SITE_CONFIG.canonicalUrl}/new`,
    siteName: SITE_CONFIG.name,
    images: [{ url: SITE_CONFIG.images.heroBanner, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "New Arrivals & Latest Listings | OpenedTrade",
    description:
      "Discover the freshest product drops, new store launches, and newly added service specialists on OpenedTrade.",
    site: SITE_CONFIG.social.twitterHandle,
  },
};

export default async function NewPage() {
  const [productsPage, servicesPage] = await Promise.all([
    getProductsPage({ limit: 48, compact: true }),
    getServicesPage({ limit: 48, compact: true }),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "New Arrivals", url: "/new" },
  ]);

  return (
    <>
      <JsonLd id="ld-new-breadcrumb" data={breadcrumbSchema} />
      <NewThingsShell productsData={productsPage.items} servicesData={servicesPage.items} />
    </>
  );
}
