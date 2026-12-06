import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";

import { BRAND_ASSETS } from "@/constants/brand";
import "@/styles/globals.css";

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
  metadataBase: new URL("https://deliveryagent.openedtrade.com"),
  title: {
    default: "OpenedTrade Workforce | Delivery Agents & Service Executors Network",
    template: "%s | OpenedTrade Workforce",
  },
  description:
    "Official operational execution platform for OpenedTrade delivery agents and service executors. Real-time order dispatch, task execution, earnings tracking, and automated onboarding.",
  keywords: [
    "OpenedTrade",
    "OpenedTrade Workforce",
    "delivery agent",
    "service executor",
    "field operations",
    "hyperlocal delivery network",
    "logistics partner",
    "service partner",
    "dispatch management",
    "earnings dashboard",
  ],
  authors: [{ name: "OpenedTrade Operations", url: "https://deliveryagent.openedtrade.com" }],
  creator: "OpenedTrade",
  publisher: "OpenedTrade",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "https://deliveryagent.openedtrade.com",
    languages: {
      "en-US": "https://deliveryagent.openedtrade.com",
      "en-IN": "https://deliveryagent.openedtrade.in",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://deliveryagent.openedtrade.com",
    siteName: "OpenedTrade Workforce Operations",
    title: "OpenedTrade Workforce | Delivery Agents & Service Executors Network",
    description:
      "Join the OpenedTrade delivery and service fulfillment network. Fast-track onboarding, automated dispatch, route optimization, and transparent payouts.",
    images: [
      {
        url: "https://res.cloudinary.com/wlvji4hx/image/upload/v1/opentrade/admin/assets/og-workforce-banner.png",
        width: 1200,
        height: 630,
        alt: "OpenedTrade Workforce Network",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@Openedtradein",
    creator: "@Openedtradein",
    title: "OpenedTrade Workforce | Delivery Agents & Service Executors Network",
    description:
      "Official workforce operations platform for OpenedTrade delivery agents and service executors. Hyperlocal logistics and on-demand services.",
    images: [
      "https://res.cloudinary.com/wlvji4hx/image/upload/v1/opentrade/admin/assets/og-workforce-banner.png",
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
  icons: {
    icon: [
      { url: BRAND_ASSETS.favicon },
      { url: BRAND_ASSETS.logo, type: "image/png" },
    ],
    apple: [
      { url: BRAND_ASSETS.appleTouchIcon, sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://deliveryagent.openedtrade.com/#organization",
      "name": "OpenedTrade Workforce & Delivery Network",
      "url": "https://deliveryagent.openedtrade.com",
      "logo": {
        "@type": "ImageObject",
        "url": "https://res.cloudinary.com/wlvji4hx/image/upload/v1/opentrade/admin/assets/logo.png",
      },
      "sameAs": [
        "https://www.instagram.com/openedtrade/",
        "https://www.facebook.com/openedtrade/",
        "https://www.linkedin.com/company/openedtrade/",
        "https://x.com/Openedtradein/",
        "https://www.youtube.com/@Openedtrade",
      ],
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "Workforce Partner Support",
        "availableLanguage": ["English", "Hindi"],
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://deliveryagent.openedtrade.com/#website",
      "url": "https://deliveryagent.openedtrade.com",
      "name": "OpenedTrade Workforce Operations",
      "description":
        "Operational execution platform for OpenedTrade delivery agents and service executors.",
      "publisher": {
        "@id": "https://deliveryagent.openedtrade.com/#organization",
      },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${inter.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body
        className="min-h-screen bg-white text-slate-900 antialiased"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
