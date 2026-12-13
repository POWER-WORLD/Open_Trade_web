import type { Metadata, Viewport } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';

import '../index.css';
import { Providers } from './providers';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#f59e0b',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://seller.openedtrade.com'),
  title: {
    default: 'OpenedTrade Seller Hub | Merchant Operations & B2B Commerce Portal',
    template: '%s | OpenedTrade Seller Hub',
  },
  description:
    'OpenedTrade Seller Hub is India’s premier unified merchant operations portal for multi-channel commerce, inventory dispatch, service booking management, and high-growth B2B enterprise trade execution.',
  applicationName: 'OpenedTrade Seller Hub',
  authors: [{ name: 'OpenedTrade', url: 'https://openedtrade.com' }],
  generator: 'Next.js',
  keywords: [
    'OpenedTrade Seller',
    'OpenedTrade Merchant Hub',
    'B2B Commerce India',
    'Seller Portal',
    'Merchant Dashboard',
    'Multi-vendor Marketplace',
    'Inventory Management',
    'Service Booking Management',
    'Online Seller Registration',
    'Wholesale Distribution India',
  ],
  referrer: 'origin-when-cross-origin',
  creator: 'OpenedTrade',
  publisher: 'OpenedTrade',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: 'https://seller.openedtrade.com',
    languages: {
      'en-IN': 'https://seller.openedtrade.in',
      'en-US': 'https://seller.openedtrade.com',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://seller.openedtrade.com',
    title: 'OpenedTrade Seller Hub | Merchant Operations & B2B Commerce',
    description:
      'Manage catalog, inventory, service bookings, dispatch, and payouts on OpenedTrade - India’s decentralized open commerce and trade ecosystem.',
    siteName: 'OpenedTrade Seller Hub',
    images: [
      {
        url: 'https://res.cloudinary.com/wlvji4hx/image/upload/v1/opentrade/branding/seller-og-banner.png',
        width: 1200,
        height: 630,
        alt: 'OpenedTrade Seller Portal',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OpenedTrade Seller Hub | Merchant Operations & B2B Commerce',
    description:
      'Scale your wholesale and retail business with streamlined multi-channel inventory, fast settlements, and nationwide delivery.',
    site: '@Openedtradein',
    creator: '@Openedtradein',
    images: ['https://res.cloudinary.com/wlvji4hx/image/upload/v1/opentrade/branding/seller-twitter-card.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/ico/favicon.ico' },
      { url: '/images/openedtrade-logo.png', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/images/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://openedtrade.com/#organization',
      name: 'OpenedTrade',
      url: 'https://openedtrade.com',
      logo: 'https://res.cloudinary.com/wlvji4hx/image/upload/v1/opentrade/branding/logo.png',
      sameAs: [
        'https://www.instagram.com/openedtrade/',
        'https://www.facebook.com/openedtrade/',
        'https://www.linkedin.com/company/openedtrade/',
        'https://x.com/Openedtradein/',
        'https://www.youtube.com/@Openedtrade',
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'Customer Support',
        email: 'opentradeindia@gmail.com',
        availableLanguage: ['English', 'Hindi'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://seller.openedtrade.com/#website',
      url: 'https://seller.openedtrade.com',
      name: 'OpenedTrade Seller Hub',
      publisher: {
        '@id': 'https://openedtrade.com/#organization',
      },
      inLanguage: 'en-IN',
    },
    {
      '@type': 'WebApplication',
      '@id': 'https://seller.openedtrade.com/#webapp',
      url: 'https://seller.openedtrade.com',
      name: 'OpenedTrade Seller Portal',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'All',
      browserRequirements: 'Requires JavaScript. Requires HTML5.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
      publisher: {
        '@id': 'https://openedtrade.com/#organization',
      },
    },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${inter.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-white text-slate-900 font-sans antialiased" suppressHydrationWarning>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
