import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";
import { getProductsPage } from "@/lib/productData";
import { getServicesPage } from "@/lib/serviceData";
import { getShopsPage } from "@/lib/shopData";
import { getProvidersPage } from "@/lib/providerData";

/**
 * Next.js Sitemap Route Handler
 * Generates sitemap.xml with canonical URLs, alternate hreflang references,
 * update frequencies, and priority weights across all public buyer routes.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_CONFIG.canonicalUrl;
  const alternateUrl = SITE_CONFIG.alternateUrl;
  const now = new Date();

  // Static core public catalog and exploration routes
  const staticRoutes: Array<{
    url: string;
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { url: baseUrl, path: "", changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/products`, path: "/products", changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/services`, path: "/services", changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/shops`, path: "/shops", changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/providers`, path: "/providers", changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/deals`, path: "/deals", changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/featured`, path: "/featured", changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/new`, path: "/new", changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/reviews`, path: "/reviews", changeFrequency: "weekly", priority: 0.7 },

    // Informational & Policy Pages
    { url: `${baseUrl}/info/about-us`, path: "/info/about-us", changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/info/customer-service`, path: "/info/customer-service", changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/info/help-faqs`, path: "/info/help-faqs", changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/info/terms-of-service`, path: "/info/terms-of-service", changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/info/privacy-policy`, path: "/info/privacy-policy", changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/info/cookie-policy`, path: "/info/cookie-policy", changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/info/intellectual-property`, path: "/info/intellectual-property", changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/info/accessibility`, path: "/info/accessibility", changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/info/shipping-rates-&-policies`, path: "/info/shipping-rates-&-policies", changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/info/return-&-refund-policy`, path: "/info/return-&-refund-policy", changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/info/delivery-information`, path: "/info/delivery-information", changeFrequency: "monthly", priority: 0.5 },
  ];

  const sitemapEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: route.url,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
    alternates: {
      languages: {
        "en-US": `${baseUrl}${route.path}`,
        "en-IN": `${alternateUrl}${route.path}`,
      },
    },
  }));

  // Attempt dynamic inclusion of published products, services, shops, and providers (bounded compact pages)
  try {
    const [productsPage, servicesPage, shopsPage, providersPage] = await Promise.all([
      getProductsPage({ limit: 200, compact: true }).catch(() => ({ items: [] })),
      getServicesPage({ limit: 200, compact: true }).catch(() => ({ items: [] })),
      getShopsPage({ limit: 200, compact: true }).catch(() => ({ items: [] })),
      getProvidersPage({ limit: 200, compact: true }).catch(() => ({ items: [] })),
    ]);
    const products = productsPage.items;
    const services = servicesPage.items;
    const shops = shopsPage.items;
    const providers = providersPage.items;

    for (const product of products) {
      if (product.product_id) {
        sitemapEntries.push({
          url: `${baseUrl}/product/${product.product_id}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.8,
          alternates: {
            languages: {
              "en-US": `${baseUrl}/product/${product.product_id}`,
              "en-IN": `${alternateUrl}/product/${product.product_id}`,
            },
          },
        });
      }
    }

    for (const service of services) {
      if (service.service_id) {
        sitemapEntries.push({
          url: `${baseUrl}/service/${service.service_id}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.8,
          alternates: {
            languages: {
              "en-US": `${baseUrl}/service/${service.service_id}`,
              "en-IN": `${alternateUrl}/service/${service.service_id}`,
            },
          },
        });
      }
    }

    for (const shop of shops) {
      const slug = shop.shop_slug || shop.shop_id;
      if (slug) {
        sitemapEntries.push({
          url: `${baseUrl}/shop/${slug}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.8,
          alternates: {
            languages: {
              "en-US": `${baseUrl}/shop/${slug}`,
              "en-IN": `${alternateUrl}/shop/${slug}`,
            },
          },
        });
      }
    }

    for (const provider of providers) {
      if (provider.provider_id) {
        sitemapEntries.push({
          url: `${baseUrl}/provider/${provider.provider_id}`,
          lastModified: now,
          changeFrequency: "weekly",
          priority: 0.8,
          alternates: {
            languages: {
              "en-US": `${baseUrl}/provider/${provider.provider_id}`,
              "en-IN": `${alternateUrl}/provider/${provider.provider_id}`,
            },
          },
        });
      }
    }
  } catch {
    // Non-fatal: dynamic fetch failures fallback gracefully to static catalog entries
  }

  return sitemapEntries;
}

