/**
 * OpenedTrade Centralized Site & SEO Configuration
 * Senior Developer Standard — Single Source of Truth for domains, metadata, social channels, and structured data
 */

export const SITE_CONFIG = {
  name: "OpenedTrade",
  legalName: "OpenedTrade Technologies Private Limited",
  shortName: "OpenedTrade",
  domain: "openedtrade.com",
  canonicalUrl: "https://openedtrade.com",
  alternateUrl: "https://openedtrade.in",
  vercelFrontendUrl: "https://openedtrade.vercel.app",
  vercelBackendUrl: "https://open-trade-web2.vercel.app",
  backendApiOrigin: process.env.NEXT_PUBLIC_API_ORIGIN || "http://localhost:5002",
  backendApiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5002/api",

  titleTemplate: "%s | OpenedTrade — The Premier Multi-Vendor Marketplace",
  defaultTitle: "OpenedTrade — One Marketplace. Endless Opportunities.",
  defaultDescription:
    "Buy, Sell, Hire, and Grow on OpenedTrade. Discover verified shops, premium products, expert services, and freelance specialists across India and worldwide.",
  
  keywords: [
    "OpenedTrade",
    "OpenedTrade India",
    "OpenTrade",
    "online marketplace",
    "buy products online",
    "hire services",
    "verified shops",
    "service providers",
    "local business directory",
    "freelance specialists",
    "b2b and b2c marketplace",
    "ecommerce india",
    "trusted sellers",
    "express delivery",
  ],

  locale: "en_US",
  alternateLocales: ["en_IN"],

  images: {
    logo: "https://openedtrade.com/images/openedtrade-logo.png",
    heroBanner: "https://openedtrade.com/images/openedtrade-hero-banner.jpg",
    dealsBanner: "https://openedtrade.com/images/openedtrade-deals-banner.jpg",
    appleTouchIcon: "https://openedtrade.com/images/apple-touch-icon.png",
    faviconIco: "https://openedtrade.com/ico/favicon.ico",
  },

  social: {
    instagram: "https://www.instagram.com/openedtrade/",
    facebook: "https://www.facebook.com/openedtrade/",
    linkedin: "https://www.linkedin.com/company/openedtrade/",
    twitter: "https://x.com/Openedtradein/",
    twitterHandle: "@Openedtradein",
    youtube: "https://www.youtube.com/@Openedtrade",
  },

  cloudinary: {
    cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "wlvji4hx",
    uploadPreset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "opentrade_upload",
    apiBaseUrl: "https://api.cloudinary.com/v1_1/wlvji4hx",
    deliveryBaseUrl: "https://res.cloudinary.com/wlvji4hx",
  },

  contact: {
    email: "opentradeindia@gmail.com",
    addressCountry: "IN",
    addressRegion: "India",
  },
} as const;

/**
 * Returns full canonical URL for a given pathname
 */
export function getCanonicalUrl(path = ""): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_CONFIG.canonicalUrl}${cleanPath === "/" ? "" : cleanPath}`;
}

/**
 * Returns alternate Indian domain URL for a given pathname
 */
export function getAlternateUrl(path = ""): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_CONFIG.alternateUrl}${cleanPath === "/" ? "" : cleanPath}`;
}

/**
 * Schema.org WebSite JSON-LD definition
 */
export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_CONFIG.canonicalUrl}/#website`,
    url: SITE_CONFIG.canonicalUrl,
    name: SITE_CONFIG.name,
    alternateName: ["OpenedTrade India", "OpenedTrade.com", "OpenedTrade.in"],
    description: SITE_CONFIG.defaultDescription,
    potentialAction: [
      {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE_CONFIG.canonicalUrl}/products?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    ],
    inLanguage: ["en-US", "en-IN"],
  };
}

/**
 * Schema.org Organization JSON-LD definition
 */
export function buildOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_CONFIG.canonicalUrl}/#organization`,
    name: SITE_CONFIG.name,
    legalName: SITE_CONFIG.legalName,
    url: SITE_CONFIG.canonicalUrl,
    logo: {
      "@type": "ImageObject",
      url: SITE_CONFIG.images.logo,
      caption: "OpenedTrade Official Logo",
    },
    image: SITE_CONFIG.images.heroBanner,
    sameAs: [
      SITE_CONFIG.social.instagram,
      SITE_CONFIG.social.facebook,
      SITE_CONFIG.social.linkedin,
      SITE_CONFIG.social.twitter,
      SITE_CONFIG.social.youtube,
    ],
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        email: SITE_CONFIG.contact.email,
        availableLanguage: ["English", "Hindi"],
        areaServed: ["IN", "Worldwide"],
      },
    ],
  };
}

/**
 * Schema.org Marketplace / OnlineStore JSON-LD definition
 */
export function buildMarketplaceSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": `${SITE_CONFIG.canonicalUrl}/#store`,
    name: "OpenedTrade Marketplace",
    url: SITE_CONFIG.canonicalUrl,
    description: SITE_CONFIG.defaultDescription,
    image: SITE_CONFIG.images.heroBanner,
    parentOrganization: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.canonicalUrl,
    },
    paymentAccepted: ["Cash", "Credit Card", "Debit Card", "UPI", "Net Banking"],
    currenciesAccepted: "INR, USD",
    areaServed: [
      {
        "@type": "Country",
        name: "India",
      },
    ],
  };
}

/**
 * Schema.org BreadcrumbList JSON-LD definition
 */
export function buildBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : getCanonicalUrl(item.url),
    })),
  };
}

/**
 * Schema.org Product JSON-LD definition
 */
export function buildProductSchema(product: {
  product_id: string;
  product_name: string;
  product_description?: string;
  product_price: number;
  product_discount_price?: number;
  product_images?: string[];
  product_stock_quantity?: number;
  shop_name?: string;
  brand?: string;
  rating?: number;
  reviewsCount?: number;
}) {
  const primaryImage =
    product.product_images && product.product_images.length > 0
      ? product.product_images[0]
      : SITE_CONFIG.images.heroBanner;

  const resolvedPrice =
    product.product_discount_price && product.product_discount_price > 0
      ? product.product_discount_price
      : product.product_price;

  const isInStock = (product.product_stock_quantity ?? 1) > 0;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${SITE_CONFIG.canonicalUrl}/product/${product.product_id}#product`,
    name: product.product_name,
    description: product.product_description || product.product_name,
    image: product.product_images && product.product_images.length > 0 ? product.product_images : [primaryImage],
    sku: product.product_id,
    offers: {
      "@type": "Offer",
      url: `${SITE_CONFIG.canonicalUrl}/product/${product.product_id}`,
      priceCurrency: "INR",
      price: resolvedPrice,
      itemCondition: "https://schema.org/NewCondition",
      availability: isInStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: product.shop_name || SITE_CONFIG.name,
      },
    },
  };

  if (product.brand) {
    schema.brand = {
      "@type": "Brand",
      name: product.brand,
    };
  }

  if (product.rating && product.reviewsCount && product.reviewsCount > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviewsCount,
      bestRating: "5",
      worstRating: "1",
    };
  }

  return schema;
}

/**
 * Schema.org Service JSON-LD definition
 */
export function buildServiceSchema(service: {
  service_id: string;
  service_name: string;
  service_description?: string;
  service_price: number;
  service_images?: string[];
  provider_name?: string;
  rating?: number;
  reviewsCount?: number;
}) {
  const primaryImage =
    service.service_images && service.service_images.length > 0
      ? service.service_images[0]
      : SITE_CONFIG.images.heroBanner;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${SITE_CONFIG.canonicalUrl}/service/${service.service_id}#service`,
    name: service.service_name,
    description: service.service_description || service.service_name,
    image: primaryImage,
    serviceType: service.service_name,
    provider: {
      "@type": "LocalBusiness",
      name: service.provider_name || SITE_CONFIG.name,
    },
    offers: {
      "@type": "Offer",
      url: `${SITE_CONFIG.canonicalUrl}/service/${service.service_id}`,
      priceCurrency: "INR",
      price: service.service_price,
      availability: "https://schema.org/InStock",
    },
  };

  if (service.rating && service.reviewsCount && service.reviewsCount > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: service.rating,
      reviewCount: service.reviewsCount,
      bestRating: "5",
      worstRating: "1",
    };
  }

  return schema;
}

/**
 * Schema.org LocalBusiness / Store JSON-LD definition
 */
export function buildStoreSchema(shop: {
  shop_id: string;
  shop_name: string;
  shop_slug?: string;
  shop_description?: string;
  shop_address?: string;
  shop_city?: string;
  shop_state?: string;
  shop_country?: string;
  shop_pin_code?: string;
  shop_logo_url?: string;
  rating?: number;
  reviewsCount?: number;
}) {
  const slug = shop.shop_slug || shop.shop_id;
  const logo = shop.shop_logo_url || SITE_CONFIG.images.logo;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${SITE_CONFIG.canonicalUrl}/shop/${slug}#store`,
    name: shop.shop_name,
    description: shop.shop_description || shop.shop_name,
    url: `${SITE_CONFIG.canonicalUrl}/shop/${slug}`,
    image: logo,
    address: {
      "@type": "PostalAddress",
      streetAddress: shop.shop_address || "Commercial Center",
      addressLocality: shop.shop_city || "New Delhi",
      addressRegion: shop.shop_state || "Delhi",
      postalCode: shop.shop_pin_code || "110001",
      addressCountry: shop.shop_country || "India",
    },
  };

  if (shop.rating && shop.reviewsCount && shop.reviewsCount > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: shop.rating,
      reviewCount: shop.reviewsCount,
      bestRating: "5",
      worstRating: "1",
    };
  }

  return schema;
}

