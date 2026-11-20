import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/login",
          "/login/*",
          "/register",
          "/apply",
          "/track",
        ],
        disallow: [
          "/delivery/",
          "/delivery/*",
          "/executor/",
          "/executor/*",
          "/api/",
          "/api/*",
        ],
      },
    ],
    sitemap: [
      "https://deliveryagent.openedtrade.com/sitemap.xml",
      "https://serviceexecuter.openedtrade.com/sitemap.xml",
    ],
  };
}
