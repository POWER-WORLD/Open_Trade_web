import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";

import { ResponseAlertViewport } from "@/components/ui/ResponseAlert";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  SITE_CONFIG,
  buildWebSiteSchema,
  buildOrganizationSchema,
  buildMarketplaceSchema,
} from "@/config/site";

import "@/styles/globals.css";
import "@/styles/reviews.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.canonicalUrl),
  title: {
    default: SITE_CONFIG.defaultTitle,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.defaultDescription,
  applicationName: SITE_CONFIG.name,
  keywords: [...SITE_CONFIG.keywords],
  authors: [{ name: SITE_CONFIG.name, url: SITE_CONFIG.canonicalUrl }],
  creator: SITE_CONFIG.name,
  publisher: SITE_CONFIG.name,
  category: "ecommerce",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: SITE_CONFIG.canonicalUrl,
    languages: {
      "en-US": SITE_CONFIG.canonicalUrl,
      "en-IN": SITE_CONFIG.alternateUrl,
    },
  },
  openGraph: {
    title: SITE_CONFIG.defaultTitle,
    description: SITE_CONFIG.defaultDescription,
    url: SITE_CONFIG.canonicalUrl,
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: "/images/openedtrade-hero-banner.jpg",
        width: 1200,
        height: 630,
        alt: "OpenedTrade — One Marketplace. Endless Opportunities.",
      },
    ],
    locale: "en_US",
    alternateLocale: ["en_IN"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.defaultTitle,
    description: SITE_CONFIG.defaultDescription,
    site: SITE_CONFIG.social.twitterHandle,
    creator: SITE_CONFIG.social.twitterHandle,
    images: ["/images/openedtrade-hero-banner.jpg"],
  },
  icons: {
    icon: [
      { url: "/ico/favicon.ico" },
      { url: "/images/openedtrade-logo.png", type: "image/png" },
    ],
    apple: [
      { url: "/images/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const websiteSchema = buildWebSiteSchema();
  const organizationSchema = buildOrganizationSchema();
  const marketplaceSchema = buildMarketplaceSchema();

  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${inter.variable}`}>
      <head>
        <JsonLd id="ld-website" data={websiteSchema} />
        <JsonLd id="ld-organization" data={organizationSchema} />
        <JsonLd id="ld-marketplace" data={marketplaceSchema} />
      </head>
      <body className="min-h-screen bg-white text-slate-900 antialiased" suppressHydrationWarning>
        <ResponseAlertViewport />
        {children}
      </body>
    </html>
  );
}
