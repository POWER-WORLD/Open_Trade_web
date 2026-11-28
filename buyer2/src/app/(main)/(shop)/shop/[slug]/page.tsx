import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getProductsPage } from "@/lib/productData";
import { getShopBySlug } from "@/lib/shopData";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildStoreSchema, buildBreadcrumbSchema } from "@/config/site";

type ShopRoutePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ShopRoutePageProps): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getShopBySlug(slug);

  if (!shop) {
    return {
      title: "Shop Not Found",
    };
  }

  const title = `${shop.shop_name} — Official Store | OpenedTrade`;
  const description =
    shop.shop_description?.slice(0, 160) ||
    `Visit ${shop.shop_name} on OpenedTrade. Browse catalog, discover authentic products, check seller reviews, and order with confidence.`;
  const logo = shop.shop_logo_url || SITE_CONFIG.images.logo;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.canonicalUrl}/shop/${shop.shop_slug || shop.shop_id}`,
      languages: {
        "en-US": `${SITE_CONFIG.canonicalUrl}/shop/${shop.shop_slug || shop.shop_id}`,
        "en-IN": `${SITE_CONFIG.alternateUrl}/shop/${shop.shop_slug || shop.shop_id}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_CONFIG.canonicalUrl}/shop/${shop.shop_slug || shop.shop_id}`,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: logo,
          alt: shop.shop_name,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      site: SITE_CONFIG.social.twitterHandle,
      images: [logo],
    },
  };
}

export default async function ShopRoutePage({ params }: ShopRoutePageProps) {
  const { slug } = await params;
  const shop = await getShopBySlug(slug);

  if (!shop) {
    notFound();
  }

  const shopProductsPage = await getProductsPage({
    shop: shop.shop_id || shop.shop_slug || slug,
    limit: 48,
    compact: true,
  });

  const storeSchema = buildStoreSchema({
    shop_id: shop.shop_id,
    shop_name: shop.shop_name,
    shop_slug: shop.shop_slug,
    shop_description: shop.shop_description,
    shop_address: shop.shop_address,
    shop_city: shop.shop_city,
    shop_state: shop.shop_state,
    shop_country: shop.shop_country,
    shop_pin_code: shop.shop_pin_code,
    shop_logo_url: shop.shop_logo_url,
    rating: shop.rating,
    reviewsCount: shop.reviewsCount,
  });

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Shops", url: "/shops" },
    { name: shop.shop_name, url: `/shop/${shop.shop_slug || shop.shop_id}` },
  ]);

  return (
    <>
      <JsonLd id="ld-store" data={storeSchema} />
      <JsonLd id="ld-store-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        selectedShop={shop}
        shopsData={[shop]}
        productsData={shopProductsPage.items}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
