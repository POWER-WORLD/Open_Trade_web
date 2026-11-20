import type { Metadata } from "next";
import ShopsPage from "./(shop)/shops/page";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: "OpenedTrade — One Marketplace. Endless Opportunities.",
  description:
    "Buy, Sell, Hire, and Grow on OpenedTrade. Discover verified shops, premium products, expert services, and freelance specialists across India and worldwide.",
  alternates: {
    canonical: SITE_CONFIG.canonicalUrl,
    languages: {
      "en-US": SITE_CONFIG.canonicalUrl,
      "en-IN": SITE_CONFIG.alternateUrl,
    },
  },
  openGraph: {
    title: "OpenedTrade — One Marketplace. Endless Opportunities.",
    description:
      "Buy, Sell, Hire, and Grow on OpenedTrade. Discover verified shops, premium products, expert services, and freelance specialists across India and worldwide.",
    url: SITE_CONFIG.canonicalUrl,
    siteName: SITE_CONFIG.name,
    images: [{ url: SITE_CONFIG.images.heroBanner, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "OpenedTrade — One Marketplace. Endless Opportunities.",
    description:
      "Buy, Sell, Hire, and Grow on OpenedTrade. Discover verified shops, premium products, expert services, and freelance specialists across India and worldwide.",
    site: SITE_CONFIG.social.twitterHandle,
  },
};

export default ShopsPage;
