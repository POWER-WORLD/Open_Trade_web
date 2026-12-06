export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "OpenedTrade Workforce";
export const BRAND_REGION = process.env.NEXT_PUBLIC_BRAND_REGION ?? "Global Operations";
export const BRAND_TAGLINE = "One Marketplace. Endless Opportunities.";
export const WORKFORCE_TAGLINE = "Workforce Operations Network";

export const BRAND_ASSETS = {
  logo: "/images/openedtrade-logo.png",
  appleTouchIcon: "/images/apple-touch-icon.png",
  favicon: "/ico/favicon.ico",
  rootFavicon: "/favicon.ico",
} as const;

export const BRAND_DOMAINS = {
  marketplace: "https://www.openedtrade.com",
  frontendVercel: "https://openedtradedeliver.vercel.app",
  backendVercel: "https://open-trade-web3.vercel.app",
  deliveryAgent: {
    com: "https://deliveryagent.openedtrade.com",
    in: "https://deliveryagent.openedtrade.in",
  },
  serviceExecuter: {
    com: "https://serviceexecuter.openedtrade.com",
    in: "https://serviceexecuter.openedtrade.in",
  },
} as const;

export const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/openedtrade/",
  facebook: "https://www.facebook.com/openedtrade/",
  linkedin: "https://www.linkedin.com/company/openedtrade/",
  twitter: "https://x.com/Openedtradein/",
  youtube: "https://www.youtube.com/@Openedtrade",
} as const;

export const CLOUDINARY_CONSTANTS = {
  cloudName: "wlvji4hx",
  uploadPreset: "opentrade_upload",
  apiBaseUrl: "https://api.cloudinary.com/v1_1/wlvji4hx",
  deliveryBaseUrl: "https://res.cloudinary.com/wlvji4hx",
} as const;
