import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const deliveryBaseUrl = "https://deliveryagent.openedtrade.com";
  const serviceBaseUrl = "https://serviceexecuter.openedtrade.com";
  const lastModified = new Date();

  return [
    // Delivery Fleet Portal URLs
    {
      url: `${deliveryBaseUrl}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1.0,
      alternates: {
        languages: {
          "en-US": `${deliveryBaseUrl}/`,
          "en-IN": "https://deliveryagent.openedtrade.in/",
        },
      },
    },
    {
      url: `${deliveryBaseUrl}/login`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${deliveryBaseUrl}/register`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${deliveryBaseUrl}/apply`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${deliveryBaseUrl}/track`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.7,
    },

    // Service Specialist Portal URLs
    {
      url: `${serviceBaseUrl}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1.0,
      alternates: {
        languages: {
          "en-US": `${serviceBaseUrl}/`,
          "en-IN": "https://serviceexecuter.openedtrade.in/",
        },
      },
    },
    {
      url: `${serviceBaseUrl}/login`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${serviceBaseUrl}/register`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${serviceBaseUrl}/apply`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${serviceBaseUrl}/track`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.7,
    },
  ];
}
