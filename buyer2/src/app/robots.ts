import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";

/**
 * Next.js Robots Route Handler
 * Configures search engine crawl rules for OpenedTrade Buyer Platform.
 * Allows indexation of public commerce discovery pages while protecting private account,
 * transaction, checkout, and API routes.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/products",
          "/products/*",
          "/product/*",
          "/services",
          "/services/*",
          "/service/*",
          "/shops",
          "/shops/*",
          "/shop/*",
          "/providers",
          "/providers/*",
          "/provider/*",
          "/deals",
          "/deals/*",
          "/featured",
          "/featured/*",
          "/trending",
          "/trending/*",
          "/new",
          "/new/*",
          "/info/*",
          "/reviews",
          "/reviews/*",
          "/images/*",
          "/ico/*",
        ],
        disallow: [
          "/checkout",
          "/checkout/*",
          "/cart",
          "/cart/*",
          "/dashboard",
          "/dashboard/*",
          "/profile",
          "/profile/*",
          "/orders",
          "/orders/*",
          "/inquiries",
          "/inquiries/*",
          "/messages",
          "/messages/*",
          "/notifications",
          "/notifications/*",
          "/addresses",
          "/addresses/*",
          "/bookings",
          "/bookings/*",
          "/wishlist",
          "/wishlist/*",
          "/settings",
          "/settings/*",
          "/api/*",
          "/login",
          "/signup",
          "/forgot-password",
          "/verify-otp",
        ],
      },
    ],
    sitemap: `${SITE_CONFIG.canonicalUrl}/sitemap.xml`,
    host: SITE_CONFIG.canonicalUrl,
  };
}

