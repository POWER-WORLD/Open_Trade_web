import type { Metadata } from "next";
import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getAllProducts } from "@/lib/productData";
import { getAllShops } from "@/lib/shopData";
import { getAllServices } from "@/lib/serviceData";
import { getAllProviders } from "@/lib/providerData";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildBreadcrumbSchema } from "@/config/site";

export const metadata: Metadata = {
  title: "Products Marketplace",
  description:
    "Explore thousands of verified products from top shops and vendors across India on OpenedTrade. Enjoy competitive prices, express delivery, and buyer protection.",
  alternates: {
    canonical: `${SITE_CONFIG.canonicalUrl}/products`,
    languages: {
      "en-US": `${SITE_CONFIG.canonicalUrl}/products`,
      "en-IN": `${SITE_CONFIG.alternateUrl}/products`,
    },
  },
  openGraph: {
    title: "Products Marketplace | OpenedTrade",
    description:
      "Explore thousands of verified products from top shops and vendors across India on OpenedTrade.",
    url: `${SITE_CONFIG.canonicalUrl}/products`,
    siteName: SITE_CONFIG.name,
    images: [{ url: SITE_CONFIG.images.heroBanner, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Products Marketplace | OpenedTrade",
    description:
      "Explore thousands of verified products from top shops and vendors across India on OpenedTrade.",
    site: SITE_CONFIG.social.twitterHandle,
  },
};

export default async function ProductsPage() {
  const [products, shops, services, providers] = await Promise.all([
    getAllProducts(),
    getAllShops(),
    getAllServices(),
    getAllProviders(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Products", url: "/products" },
  ]);

  return (
    <>
      <JsonLd id="ld-products-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        productsData={products}
        shopsData={shops}
        servicesData={services}
        providersData={providers}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
