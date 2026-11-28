import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";
import { getProductById, getProductsPage } from "@/lib/productData";
import { getShopBySlug } from "@/lib/shopData";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_CONFIG, buildProductSchema, buildBreadcrumbSchema } from "@/config/site";

type ProductRoutePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: ProductRoutePageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  const title = `${product.product_name} | OpenedTrade`;
  const description =
    product.product_description?.slice(0, 160) ||
    `Buy ${product.product_name} online on OpenedTrade at the best price. Verified seller, secure checkout, and fast shipping.`;
  const primaryImage =
    product.product_images && product.product_images.length > 0
      ? product.product_images[0]
      : SITE_CONFIG.images.heroBanner;

  const productSlug = product.product_slug || product.slug || product.product_id;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.canonicalUrl}/product/${productSlug}`,
      languages: {
        "en-US": `${SITE_CONFIG.canonicalUrl}/product/${productSlug}`,
        "en-IN": `${SITE_CONFIG.alternateUrl}/product/${productSlug}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${SITE_CONFIG.canonicalUrl}/product/${productSlug}`,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: primaryImage,
          alt: product.product_name,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      site: SITE_CONFIG.social.twitterHandle,
      images: [primaryImage],
    },
  };
}

export default async function ProductRoutePage({ params }: ProductRoutePageProps) {
  const { id } = await params;

  const product = await getProductById(id);

  if (!product) {
    notFound();
  }

  const [relatedProductsPage, shop] = await Promise.all([
    getProductsPage({
      category: product.category || undefined,
      limit: 12,
      compact: true,
    }),
    product.shop_id ? getShopBySlug(product.shop_id) : Promise.resolve(undefined),
  ]);

  const productSchema = buildProductSchema({
    product_id: product.product_id,
    product_name: product.product_name,
    product_description: product.product_description,
    product_price: product.product_price,
    product_discount_price: product.product_discount_price,
    product_images: product.product_images,
    product_stock_quantity: product.product_stock_quantity,
    shop_name: product.shop_name,
    brand: product.brand,
    rating: product.rating,
    reviewsCount: product.reviewsCount,
  });

  const productSlug = product.product_slug || product.slug || product.product_id;

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Products", url: "/products" },
    { name: product.product_name, url: `/product/${productSlug}` },
  ]);

  return (
    <>
      <JsonLd id="ld-product" data={productSchema} />
      <JsonLd id="ld-product-breadcrumb" data={breadcrumbSchema} />
      <MainSiteShell
        selectedProduct={product}
        productsData={relatedProductsPage.items}
        shopsData={shop ? [shop] : undefined}
      >
        {null}
      </MainSiteShell>
    </>
  );
}
