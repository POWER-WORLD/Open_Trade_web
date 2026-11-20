import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://seller.openedtrade.com';
  const currentDate = new Date().toISOString();

  return [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1.0,
      alternates: {
        languages: {
          'en-IN': 'https://seller.openedtrade.in',
          'en-US': baseUrl,
        },
      },
    },
    {
      url: `${baseUrl}/seller/login`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          'en-IN': 'https://seller.openedtrade.in/seller/login',
          'en-US': `${baseUrl}/seller/login`,
        },
      },
    },
    {
      url: `${baseUrl}/seller/register`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates: {
        languages: {
          'en-IN': 'https://seller.openedtrade.in/seller/register',
          'en-US': `${baseUrl}/seller/register`,
        },
      },
    },
    {
      url: `${baseUrl}/seller/verify`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.5,
      alternates: {
        languages: {
          'en-IN': 'https://seller.openedtrade.in/seller/verify',
          'en-US': `${baseUrl}/seller/verify`,
        },
      },
    },
  ];
}
